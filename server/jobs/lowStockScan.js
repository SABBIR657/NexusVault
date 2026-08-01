const cron = require("node-cron");
const Stock = require("../models/Stock");
const Alert = require("../models/Alert");
const { sendLowStockEmail } = require("../config/mailer");

async function runLowStockScan() {
  const stockRecords = await Stock.find()
    .populate("product", "sku name reorderPoint")
    .populate("warehouse", "name");

  const flagged = stockRecords.filter((s) => s.product && s.quantity <= s.product.reorderPoint);

  const newlyCreated = [];
  for (const record of flagged) {
    const existing = await Alert.findOne({
      type: "low_stock",
      product: record.product._id,
      warehouse: record.warehouse._id,
      resolved: false,
    });
    if (existing) continue;

    await Alert.create({
      type: "low_stock",
      product: record.product._id,
      warehouse: record.warehouse._id,
      severity: record.quantity === 0 ? "high" : "medium",
      message: `${record.product.sku} at ${record.warehouse.name}: ${record.quantity} units left (reorder point ${record.product.reorderPoint})`,
      resolved: false,
    });

    newlyCreated.push({
      sku: record.product.sku,
      name: record.product.name,
      quantity: record.quantity,
      reorderPoint: record.product.reorderPoint,
    });
  }

  if (newlyCreated.length > 0) {
    try {
      await sendLowStockEmail(newlyCreated);
    } catch (err) {
      console.error("[low-stock-scan] Email send failed:", err.message);
    }
  }

  console.log(`[low-stock-scan] Checked ${stockRecords.length} stock records, ${newlyCreated.length} new alert(s)`);
  return { checked: stockRecords.length, newAlerts: newlyCreated.length };
}

function scheduleLowStockScan() {
  const schedule = process.env.CRON_LOW_STOCK_SCHEDULE || "0 8 * * *";
  cron.schedule(schedule, () => {
    runLowStockScan().catch((err) => console.error("[low-stock-scan] failed:", err));
  });
  console.log(`Low-stock scan scheduled: "${schedule}"`);
}

module.exports = { scheduleLowStockScan, runLowStockScan };