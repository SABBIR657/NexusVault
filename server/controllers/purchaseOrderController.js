const asyncHandler = require("../middleware/asyncHandler");
const PurchaseOrder = require("../models/PurchaseOrder");
const Stock = require("../models/Stock");
const Transaction = require("../models/Transaction");

// Only these forward transitions are allowed — prevents skipping steps or going backwards
const ALLOWED_TRANSITIONS = {
  draft: ["sent"],
  sent: ["confirmed"],
  confirmed: ["received"],
  received: ["closed"],
  closed: [],
};

// @route GET /api/purchase-orders?status=&page=&limit=
const getPurchaseOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    PurchaseOrder.find(filter)
      .populate("supplier", "name")
      .populate("warehouse", "name")
      .populate("items.product", "sku name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    PurchaseOrder.countDocuments(filter),
  ]);

  res.json({ data: orders, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

// @route POST /api/purchase-orders
const createPurchaseOrder = asyncHandler(async (req, res) => {
  const { supplier, warehouse, items, expectedDelivery } = req.body;

  if (!items || items.length === 0) {
    res.status(400);
    throw new Error("A purchase order must include at least one item");
  }

  const order = await PurchaseOrder.create({
    supplier,
    warehouse,
    items,
    expectedDelivery,
    createdBy: req.user._id,
    status: "draft",
  });

  res.status(201).json(order);
});

// @route PUT /api/purchase-orders/:id/status  { status: "sent" | "confirmed" | "received" | "closed" }
const updateStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus } = req.body;
  const order = await PurchaseOrder.findById(req.params.id).populate("items.product");

  if (!order) {
    res.status(404);
    throw new Error("Purchase order not found");
  }

  const allowed = ALLOWED_TRANSITIONS[order.status] || [];
  if (!allowed.includes(nextStatus)) {
    res.status(400);
    throw new Error(`Cannot move from '${order.status}' to '${nextStatus}'`);
  }

  // Receiving a PO is the one transition with side effects: it adds stock
  // and logs a stock_in transaction for every line item.
  if (nextStatus === "received") {
    for (const item of order.items) {
      let stock = await Stock.findOne({ product: item.product._id, warehouse: order.warehouse });
      if (!stock) {
        stock = await Stock.create({ product: item.product._id, warehouse: order.warehouse, quantity: 0 });
      }
      stock.quantity += item.quantity;
      await stock.save();

      await Transaction.create({
        type: "stock_in",
        product: item.product._id,
        toWarehouse: order.warehouse,
        quantity: item.quantity,
        performedBy: req.user._id,
        note: `Received against PO ${order._id}`,
      });

      req.app.get("io").emit("stockUpdated", {
        product: item.product._id,
        warehouse: order.warehouse,
        type: "stock_in",
        quantity: item.quantity,
      });
    }
  }

  order.status = nextStatus;
  await order.save();
  res.json(order);
});

module.exports = { getPurchaseOrders, createPurchaseOrder, updateStatus };