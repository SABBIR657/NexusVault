const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");
const axios = require("axios");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
require("../models"); 

const Product = require("../models/Product");
const Stock = require("../models/Stock");
const Transaction = require("../models/Transaction");
const User = require("../models/User");

dotenv.config();

// ---- Same column mapping as seedFromKaggle.js — must stay identical ----
const COLUMNS = {
  date: "Date",
  storeId: "Store ID",
  productId: "Product ID",
  unitsSold: "Units Sold",
};

const CSV_PATH = path.join(__dirname, "../data/retail_store_inventory.csv");
const API_BASE = "http://localhost:5000/api";

// ---- Per-member row assignment (0-indexed, non-overlapping) ----
const MEMBERS = {
  mahin: { name: "Mahin Khan", tag: "Week11_Mahin", startRow: 4000, count: 5 },
  munam: { name: "Md Munam Kazi", tag: "Week11_Munam", startRow: 4005, count: 5 },
  abdullah: { name: "Abdullah Al Muzahid", tag: "Week11_Abdullah", startRow: 4010, count: 5 },
};

function parseArgs() {
  const args = {};
  process.argv.slice(2).forEach((arg) => {
    const [key, value] = arg.replace(/^--/, "").split("=");
    args[key] = value;
  });
  return args;
}

function diffDays(a, b) {
  return Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

async function getSeedUser() {
  let user = await User.findOne({ email: "seed@aims.local" });
  if (!user) {
    user = await User.create({
      name: "Data Seed Bot",
      email: "seed@aims.local",
      password: "seedbot12345",
      role: "super_admin",
    });
  }
  return user;
}

async function run() {
  const args = parseArgs();
  const memberKey = args.member;
  const token = args.token;

  if (!memberKey || !MEMBERS[memberKey]) {
    console.error(`Usage: node week11Holdout.js --member=mahin|munam|abdullah --token=<JWT>`);
    process.exit(1);
  }
  if (!token) {
    console.error("Missing --token=<JWT>. Log in via /api/auth/login and paste the returned token.");
    process.exit(1);
  }

  const { name, tag, startRow, count } = MEMBERS[memberKey];

  await connectDB();
  const seedUser = await getSeedUser();

  console.log(`Reading CSV rows ${startRow} to ${startRow + count - 1} for ${name}...`);
  const fileContent = fs.readFileSync(CSV_PATH, "utf-8");
  const allRows = parse(fileContent, { columns: true, trim: true });
  const targetRows = allRows.slice(startRow, startRow + count);

  if (targetRows.length < count) {
    console.error(`Only found ${targetRows.length} rows at that offset — check CSV length / startRow.`);
    process.exit(1);
  }

  const results = [];

  for (let i = 0; i < targetRows.length; i++) {
    const row = targetRows[i];
    const storeId = row[COLUMNS.storeId];
    const productId = row[COLUMNS.productId];
    const actualUnits = Number(row[COLUMNS.unitsSold]) || 0;
    const targetDate = new Date(row[COLUMNS.date]);
    const sku = `SKU-${storeId}-${productId}`;

    console.log(`\n[Pattern ${i + 1}] ${sku} — target date ${targetDate.toISOString().slice(0, 10)}`);

    const product = await Product.findOne({ sku });
    if (!product) {
      console.warn(`  Product ${sku} not found in DB — skipping (referential integrity check failed).`);
      continue;
    }

    // Find this product's most recent known stock-out transaction, to compute
    // how many days ahead we need to forecast to reach the held-out row's date.
    const lastTxn = await Transaction.findOne({ product: product._id, type: "stock_out" }).sort({ createdAt: -1 });

    if (!lastTxn) {
      console.warn(`  No prior history for ${sku} — cannot form a genuine hold-out forecast. Skipping.`);
      continue;
    }

    const horizonDays = diffDays(targetDate, lastTxn.createdAt);
    if (horizonDays <= 0) {
      console.warn(`  Target date is not after existing history (horizon=${horizonDays}) — this row is not a genuine unseen future point. Skipping.`);
      continue;
    }

    // --- Real end-to-end call through the running Express API, not a bypass ---
    let predictedUnits = null;
    let modelVersion = null;
    try {
      const res = await axios.get(`${API_BASE}/forecast/${product._id}`, {
        params: { horizon: Math.min(horizonDays, 90) },
        headers: { Authorization: `Bearer ${token}` },
      });
      const targetDateStr = targetDate.toISOString().slice(0, 10);
      const match = res.data.predictedDemand.find((p) => new Date(p.date).toISOString().slice(0, 10) === targetDateStr);
      predictedUnits = match ? match.units : null;
      modelVersion = res.data.modelVersion;
    } catch (err) {
      console.error(`  Forecast API call failed: ${err.response?.data?.message || err.message}`);
      continue;
    }

    if (predictedUnits === null) {
      console.warn(`  No prediction returned for exact target date — horizon may need adjusting.`);
      continue;
    }

    const squaredError = Math.pow(actualUnits - predictedUnits, 2);

    results.push({
      patternId: `${tag}-P${i + 1}`,
      sku,
      productName: product.name,
      seriesEndDate: lastTxn.createdAt.toISOString().slice(0, 10),
      targetDate: targetDate.toISOString().slice(0, 10),
      horizonDays,
      modelVersion,
      actualUnits,
      predictedUnits,
      squaredError: +squaredError.toFixed(2),
    });

    console.log(`  Actual: ${actualUnits}  Predicted: ${predictedUnits.toFixed(2)}  Model: ${modelVersion}  SqError: ${squaredError.toFixed(2)}`);

    // --- Only now, after the prediction is captured, add this row as real data ---
    // await Stock.findOneAndUpdate(
    //   { product: product._id, warehouse: (await Transaction.findOne({ product: product._id }).populate("fromWarehouse"))?.fromWarehouse || undefined },
    //   {},
    //   { upsert: false }
    // ).catch(() => {});
     // stock quantity intentionally left untouched here — see note below

    await Transaction.create({
      type: "stock_out",
      product: product._id,
      fromWarehouse: lastTxn.fromWarehouse,
      quantity: actualUnits,
      performedBy: seedUser._id,
      note: `[${tag}] Hold-out validation row, CSV index ${startRow + i}`,
      createdAt: targetDate,
    });
  }

  // ---- Summary error metrics ----
  const n = results.length;
  const sse = results.reduce((sum, r) => sum + r.squaredError, 0);
  const mse = n > 0 ? sse / n : 0;
  const rmse = Math.sqrt(mse);

  const output = {
    member: name,
    tag,
    generatedAt: new Date().toISOString(),
    patterns: results,
    summary: { n, sse: +sse.toFixed(2), mse: +mse.toFixed(2), rmse: +rmse.toFixed(2) },
  };

  const outDir = path.join(__dirname, "week11_output");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
  const outPath = path.join(outDir, `${tag}_results.json`);
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));

  console.log(`\n=== Summary for ${name} ===`);
  console.log(`Patterns evaluated: ${n}`);
  console.log(`SSE: ${sse.toFixed(2)}   MSE: ${mse.toFixed(2)}   RMSE: ${rmse.toFixed(2)}`);
  console.log(`Results written to ${outPath}`);

  await mongoose.connection.close();
  process.exit(0);
}

run().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});