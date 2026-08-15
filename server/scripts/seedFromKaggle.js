const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("../config/db");

const Category = require("../models/Category");
const Supplier = require("../models/Supplier");
const Warehouse = require("../models/Warehouse");
const Product = require("../models/Product");
const Stock = require("../models/Stock");
const Transaction = require("../models/Transaction");
const User = require("../models/User");

dotenv.config();

// Matches the exact header row of the Retail Store Inventory Forecasting Dataset.
// Only date/storeId/productId/category/inventoryLevel/unitsSold/price are used right now —
// the rest (region, unitsOrdered, demandForecast, discount, weatherCondition,
// holidayPromotion, competitorPricing, seasonality) are mapped here so the Week 8–9
// forecasting service can pull them from this same config without re-deriving it.
const COLUMNS = {
  date: "Date",
  storeId: "Store ID",
  productId: "Product ID",
  category: "Category",
  region: "Region",
  inventoryLevel: "Inventory Level",
  unitsSold: "Units Sold",
  unitsOrdered: "Units Ordered",
  demandForecast: "Demand Forecast",
  price: "Price",
  discount: "Discount",
  weatherCondition: "Weather Condition",
  holidayPromotion: "Holiday/Promotion",
  competitorPricing: "Competitor Pricing",
  seasonality: "Seasonality",
};

const CSV_PATH = path.join(__dirname, "../data/retail_store_inventory.csv");

// 👇 CHANGE THIS NUMBER to import more rows later (e.g. 1000, 20000, or Infinity for the whole file)
const MAX_ROWS = 4000;

// How many transaction docs to buffer before writing to MongoDB in one batch.
// With MAX_ROWS this small it barely matters — the final flush() after the loop
// catches whatever's left — but bump this alongside MAX_ROWS once you scale up,
// so you're not building one giant array in memory for a huge import.
const BATCH_SIZE = 200;

// In-memory maps so we only create each Category/Warehouse/Product once
const categoryMap = new Map();
const warehouseMap = new Map();
const productMap = new Map(); // key: `${storeId}::${productId}` -> { product, warehouse, latestInventory, latestDate }

const SUPPLIER_NAMES = ["Northwind Distributors", "Harborline Supply Co.", "Fieldstone Wholesale", "Meridian Foods Group"];

async function getOrCreateCategory(name) {
  if (categoryMap.has(name)) return categoryMap.get(name);
  let cat = await Category.findOne({ name });
  if (!cat) cat = await Category.create({ name });
  categoryMap.set(name, cat);
  return cat;
}

async function getOrCreateWarehouse(storeId) {
  const name = `Store ${storeId}`;
  if (warehouseMap.has(storeId)) return warehouseMap.get(storeId);
  let wh = await Warehouse.findOne({ name });
  if (!wh) wh = await Warehouse.create({ name, location: `Region for ${name}` });
  warehouseMap.set(storeId, wh);
  return wh;
}

async function seedSuppliers() {
  const suppliers = [];
  for (const name of SUPPLIER_NAMES) {
    let s = await Supplier.findOne({ name });
    if (!s) {
      s = await Supplier.create({
        name,
        contactEmail: `${name.split(" ")[0].toLowerCase()}@supplier.example.com`,
        leadTimeDays: 5 + Math.floor(Math.random() * 10),
        rating: 3 + Math.round(Math.random() * 2 * 10) / 10,
      });
    }
    suppliers.push(s);
  }
  return suppliers;
}

async function getSeedUser() {
  let user = await User.findOne({ email: "seed@aims.local" });
  if (!user) {
    user = await User.create({
      name: "Data Seed Bot",
      email: "seed@aims.local",
      password: "seedbot12345", // hashed automatically by the User model's pre-save hook
      role: "super_admin",
    });
  }
  return user;
}

async function run() {
  await connectDB();

  if (!fs.existsSync(CSV_PATH)) {
    console.error(`CSV not found at ${CSV_PATH}. Did you download and unzip the dataset there?`);
    process.exit(1);
  }

  console.log("Seeding suppliers...");
  const suppliers = await seedSuppliers();

  console.log("Seeding user for transaction attribution...");
  const seedUser = await getSeedUser();

  console.log(`Reading and parsing CSV (capped at ${MAX_ROWS} rows)...`);

  let rowCount = 0;
  const transactionBuffer = [];

  const flushTransactions = async () => {
    if (transactionBuffer.length === 0) return;
    await Transaction.insertMany(transactionBuffer, { ordered: false });
    transactionBuffer.length = 0;
  };

  const parser = fs.createReadStream(CSV_PATH).pipe(parse({ columns: true, trim: true }));

  for await (const row of parser) {
    if (rowCount >= MAX_ROWS) break;
    rowCount++;

    const storeId = row[COLUMNS.storeId];
    const productId = row[COLUMNS.productId];
    const categoryName = row[COLUMNS.category] || "Uncategorized";
    const unitsSold = Number(row[COLUMNS.unitsSold]) || 0;
    const inventoryLevel = Number(row[COLUMNS.inventoryLevel]) || 0;
    const price = Number(row[COLUMNS.price]) || 1;
    const date = new Date(row[COLUMNS.date]);

    if (!storeId || !productId) continue;

    const category = await getOrCreateCategory(categoryName);
    const warehouse = await getOrCreateWarehouse(storeId);

    const productKey = `${storeId}::${productId}`;
    let entry = productMap.get(productKey);

    if (!entry) {
      const sku = `SKU-${storeId}-${productId}`;
      let product = await Product.findOne({ sku });
      if (!product) {
        const supplier = suppliers[Math.floor(Math.random() * suppliers.length)];
        product = await Product.create({
          sku,
          name: `${categoryName} Item ${productId}`,
          category: category._id,
          supplier: supplier._id,
          unitPrice: price,
          reorderPoint: 15,
          safetyStock: 8,
        });
      }
      entry = { product, warehouse, latestInventory: inventoryLevel, latestDate: date };
      productMap.set(productKey, entry);
    } else if (date >= entry.latestDate) {
      entry.latestInventory = inventoryLevel;
      entry.latestDate = date;
    }

    // Every row becomes a stock_out transaction representing that day's sales
    if (unitsSold > 0) {
      transactionBuffer.push({
        type: "stock_out",
        product: entry.product._id,
        fromWarehouse: warehouse._id,
        quantity: unitsSold,
        performedBy: seedUser._id,
        note: "Imported from Kaggle retail-inventory dataset",
        createdAt: date,
      });
    }

    if (transactionBuffer.length >= BATCH_SIZE) {
      await flushTransactions();
      console.log(`Inserted transactions up to row ${rowCount}`);
    }
  }

  await flushTransactions();

  console.log("Writing final Stock levels...");
  const stockDocs = [];
  for (const { product, warehouse, latestInventory } of productMap.values()) {
    stockDocs.push({
      product: product._id,
      warehouse: warehouse._id,
      quantity: Math.max(latestInventory, 0),
    });
  }

  // Stock has a unique index on (product, warehouse) — upsert to avoid duplicate-key errors on re-runs
  for (const doc of stockDocs) {
    await Stock.findOneAndUpdate(
      { product: doc.product, warehouse: doc.warehouse },
      { $set: { quantity: doc.quantity } },
      { upsert: true }
    );
  }

  console.log(`Done. Seeded ${categoryMap.size} categories, ${warehouseMap.size} warehouses, ${productMap.size} products, and processed ${rowCount} CSV rows.`);
  await mongoose.connection.close();
  process.exit(0);
}

run().catch((err) => {
  console.error("Seed script failed:", err);
  process.exit(1);
});