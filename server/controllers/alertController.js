const asyncHandler = require("../middleware/asyncHandler");
const Alert = require("../models/Alert");
const Product = require("../models/Product");
const { requestAnomalyCheck } = require("../services/aiService");
const { runLowStockScan } = require("../jobs/lowStockScan");

const getAlerts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.resolved !== undefined) filter.resolved = req.query.resolved === "true";
  if (req.query.type) filter.type = req.query.type;

  const [alerts, total] = await Promise.all([
    Alert.find(filter)
      .populate("product", "sku name")
      .populate("warehouse", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Alert.countDocuments(filter),
  ]);

  res.json({ data: alerts, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

const resolveAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) {
    res.status(404);
    throw new Error("Alert not found");
  }
  alert.resolved = true;
  await alert.save();
  res.json(alert);
});

const scanProductAnomalies = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const result = await requestAnomalyCheck(product._id.toString());

  const created = [];
  for (const anomaly of result.anomalies) {
    const alreadyExists = await Alert.findOne({
      type: "anomaly",
      product: product._id,
      message: { $regex: anomaly.transactionId },
    });
    if (alreadyExists) continue;

    const alert = await Alert.create({
      type: "anomaly",
      product: product._id,
      severity: anomaly.severity,
      message: `Unusual ${anomaly.type} of ${anomaly.quantity} units on ${anomaly.date.slice(0, 10)} (z-score ${anomaly.zScore}) [txn:${anomaly.transactionId}]`,
      resolved: false,
    });
    created.push(alert);
  }

  res.json({ scanned: result.dataPointsUsed, flagged: result.anomalies.length, newAlertsCreated: created.length, alerts: created });
});

const scanLowStock = asyncHandler(async (req, res) => {
  const result = await runLowStockScan();
  res.json(result);
});

module.exports = { getAlerts, resolveAlert, scanProductAnomalies, scanLowStock };