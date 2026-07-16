const asyncHandler = require("../middleware/asyncHandler");
const Product = require("../models/Product");

// @route GET /api/products?page=1&limit=20&search=oats&category=<id>&isActive=true
const getProducts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100); // cap so nobody can request 10,000 rows at once
  const skip = (page - 1) * limit;

  const filter = {};

  // Uses the text index defined on Product (name + sku) — much faster than a regex scan
  if (req.query.search) {
    filter.$text = { $search: req.query.search };
  }
  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === "true";
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name")
      .populate("supplier", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    data: products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// @route GET /api/products/:id
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate("category", "name")
    .populate("supplier", "name leadTimeDays");

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json(product);
});

// @route POST /api/products
const createProduct = asyncHandler(async (req, res) => {
  const { sku, name, category, supplier, unitPrice, unitOfMeasure, reorderPoint, safetyStock } = req.body;

  const product = await Product.create({
    sku,
    name,
    category,
    supplier,
    unitPrice,
    unitOfMeasure,
    reorderPoint,
    safetyStock,
  });

  res.status(201).json(product);
});

// @route PUT /api/products/:id
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const fields = ["name", "category", "supplier", "unitPrice", "unitOfMeasure", "reorderPoint", "safetyStock", "isActive"];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  });

  const updated = await product.save();
  res.json(updated);
});

// @route DELETE /api/products/:id
// Soft delete — deactivates rather than removing, so historical Transactions/Stock
// records referencing this product don't end up pointing at nothing.
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  product.isActive = false;
  await product.save();
  res.json({ message: "Product deactivated" });
});

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };