const asyncHandler = require("../middleware/asyncHandler");
const Stock = require("../models/Stock");

// @route GET /api/stock?warehouse=<id>&product=<id>&page=1&limit=20
const getStock = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.warehouse) filter.warehouse = req.query.warehouse;
  if (req.query.product) filter.product = req.query.product;

  const [stock, total] = await Promise.all([
    Stock.find(filter)
      .populate("product", "sku name reorderPoint safetyStock")
      .populate("warehouse", "name location")
      .sort({ quantity: 1 }) // lowest stock first — surfaces at-risk items by default
      .skip(skip)
      .limit(limit),
    Stock.countDocuments(filter),
  ]);

  res.json({
    data: stock,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// @route GET /api/stock/product/:productId — stock for one product across all warehouses
const getStockByProduct = asyncHandler(async (req, res) => {
  const stock = await Stock.find({ product: req.params.productId }).populate("warehouse", "name location");
  res.json(stock);
});

// @route POST /api/stock — create the initial stock record for a product+warehouse pair
const createStock = asyncHandler(async (req, res) => {
  const { product, warehouse, quantity } = req.body;

  const existing = await Stock.findOne({ product, warehouse });
  if (existing) {
    res.status(400);
    throw new Error("A stock record for this product and warehouse already exists — use PUT to adjust it instead");
  }

  const stock = await Stock.create({ product, warehouse, quantity: quantity ?? 0 });
  res.status(201).json(stock);
});

// @route PUT /api/stock/:id
// Direct manual correction (e.g. fixing a miscount). Routine stock movement should go
// through the Transaction workflow in Week 7 instead, so this stays admin/manager-only.
const updateStock = asyncHandler(async (req, res) => {
  const stock = await Stock.findById(req.params.id);
  if (!stock) {
    res.status(404);
    throw new Error("Stock record not found");
  }
  stock.quantity = req.body.quantity ?? stock.quantity;
  const updated = await stock.save();
  res.json(updated);
});

module.exports = { getStock, getStockByProduct, createStock, updateStock };