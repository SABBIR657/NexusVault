const asyncHandler = require("../middleware/asyncHandler");
const Stock = require("../models/Stock");
const Transaction = require("../models/Transaction");
const Product = require("../models/Product");

const getKpis = asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 30, 365);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [allStock, soldAgg, totalProducts] = await Promise.all([
    Stock.find().populate("product", "reorderPoint"),
    Transaction.aggregate([
      { $match: { type: "stock_out", createdAt: { $gte: since } } },
      { $group: { _id: null, totalSold: { $sum: "$quantity" } } },
    ]),
    Product.countDocuments({ isActive: true }),
  ]);

  const totalStockUnits = allStock.reduce((sum, s) => sum + s.quantity, 0);
  const avgStock = allStock.length ? totalStockUnits / allStock.length : 0;
  const totalSold = soldAgg[0]?.totalSold || 0;

  const turnoverRate = avgStock > 0 ? +(totalSold / avgStock).toFixed(2) : 0;

  const stockoutRecords = allStock.filter((s) => s.quantity === 0).length;
  const stockoutRate = allStock.length ? +((stockoutRecords / allStock.length) * 100).toFixed(1) : 0;
  const lowStockRecords = allStock.filter((s) => s.product && s.quantity <= s.product.reorderPoint).length;

  res.json({
    periodDays: days,
    totalActiveProducts: totalProducts,
    totalStockUnits,
    unitsSoldInPeriod: totalSold,
    turnoverRate,
    stockoutRate,
    stockoutRecordCount: stockoutRecords,
    lowStockRecordCount: lowStockRecords,
    totalStockRecords: allStock.length,
  });
});

const getDeadStock = asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 30, 365);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const soldProductIds = await Transaction.distinct("product", { type: "stock_out", createdAt: { $gte: since } });
  const soldSet = new Set(soldProductIds.map((id) => id.toString()));

  const stockRecords = await Stock.find({ quantity: { $gt: 0 } })
    .populate("product", "sku name unitPrice")
    .populate("warehouse", "name");

  const deadStock = stockRecords
    .filter((s) => s.product && s.warehouse && !soldSet.has(s.product._id.toString()))
    .map((s) => ({
      product: s.product,
      warehouse: s.warehouse,
      quantity: s.quantity,
      tiedUpValue: +(s.quantity * (s.product.unitPrice || 0)).toFixed(2),
    }))
    .sort((a, b) => b.tiedUpValue - a.tiedUpValue);

  res.json({ periodDays: days, count: deadStock.length, data: deadStock.slice(0, 50) });
});

module.exports = { getKpis, getDeadStock };