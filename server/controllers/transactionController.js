const mongoose = require("mongoose");
const asyncHandler = require("../middleware/asyncHandler");
const Transaction = require("../models/Transaction");
const Stock = require("../models/Stock");

// Finds (or creates) a Stock doc for a product+warehouse pair, inside a session
async function getOrCreateStock(product, warehouse, session) {
  let stock = await Stock.findOne({ product, warehouse }).session(session);
  if (!stock) {
    stock = await Stock.create([{ product, warehouse, quantity: 0 }], { session }).then((r) => r[0]);
  }
  return stock;
}

// @route GET /api/transactions?product=&warehouse=&type=&page=&limit=
const getTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.product) filter.product = req.query.product;
  if (req.query.type) filter.type = req.query.type;
  if (req.query.warehouse) {
    filter.$or = [{ fromWarehouse: req.query.warehouse }, { toWarehouse: req.query.warehouse }];
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate("product", "sku name")
      .populate("fromWarehouse", "name")
      .populate("toWarehouse", "name")
      .populate("performedBy", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  res.json({ data: transactions, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

// @route POST /api/transactions/stock-in  { product, warehouse, quantity, note }
const stockIn = asyncHandler(async (req, res) => {
  const { product, warehouse, quantity, note } = req.body;
  if (!quantity || quantity <= 0) {
    res.status(400);
    throw new Error("Quantity must be greater than 0");
  }

  const session = await mongoose.startSession();
  let transaction;
  try {
    await session.withTransaction(async () => {
      const stock = await getOrCreateStock(product, warehouse, session);
      stock.quantity += Number(quantity);
      await stock.save({ session });

      const created = await Transaction.create(
        [{ type: "stock_in", product, toWarehouse: warehouse, quantity, performedBy: req.user._id, note }],
        { session }
      );
      transaction = created[0];
    });
  } finally {
    session.endSession();
  }

  req.app.get("io").emit("stockUpdated", { product, warehouse, type: "stock_in", quantity });
  res.status(201).json(transaction);
});

// @route POST /api/transactions/stock-out  { product, warehouse, quantity, note }
const stockOut = asyncHandler(async (req, res) => {
  const { product, warehouse, quantity, note } = req.body;
  if (!quantity || quantity <= 0) {
    res.status(400);
    throw new Error("Quantity must be greater than 0");
  }

  const session = await mongoose.startSession();
  let transaction;
  try {
    await session.withTransaction(async () => {
      const stock = await getOrCreateStock(product, warehouse, session);
      if (stock.quantity < quantity) {
        throw new Error(`Insufficient stock: only ${stock.quantity} available`);
      }
      stock.quantity -= Number(quantity);
      await stock.save({ session });

      const created = await Transaction.create(
        [{ type: "stock_out", product, fromWarehouse: warehouse, quantity, performedBy: req.user._id, note }],
        { session }
      );
      transaction = created[0];
    });
  } finally {
    session.endSession();
  }

  req.app.get("io").emit("stockUpdated", { product, warehouse, type: "stock_out", quantity });
  res.status(201).json(transaction);
});

// @route POST /api/transactions/transfer  { product, fromWarehouse, toWarehouse, quantity, note }
const transfer = asyncHandler(async (req, res) => {
  const { product, fromWarehouse, toWarehouse, quantity, note } = req.body;
  if (!quantity || quantity <= 0) {
    res.status(400);
    throw new Error("Quantity must be greater than 0");
  }
  if (fromWarehouse === toWarehouse) {
    res.status(400);
    throw new Error("Source and destination warehouse must be different");
  }

  const session = await mongoose.startSession();
  let transaction;
  try {
    await session.withTransaction(async () => {
      const sourceStock = await getOrCreateStock(product, fromWarehouse, session);
      if (sourceStock.quantity < quantity) {
        throw new Error(`Insufficient stock at source: only ${sourceStock.quantity} available`);
      }
      sourceStock.quantity -= Number(quantity);
      await sourceStock.save({ session });

      const destStock = await getOrCreateStock(product, toWarehouse, session);
      destStock.quantity += Number(quantity);
      await destStock.save({ session });

      const created = await Transaction.create(
        [{ type: "transfer", product, fromWarehouse, toWarehouse, quantity, performedBy: req.user._id, note }],
        { session }
      );
      transaction = created[0];
    });
  } finally {
    session.endSession();
  }

  req.app.get("io").emit("stockUpdated", { product, fromWarehouse, toWarehouse, type: "transfer", quantity });
  res.status(201).json(transaction);
});

module.exports = { getTransactions, stockIn, stockOut, transfer };