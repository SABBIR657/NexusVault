const asyncHandler = require("../middleware/asyncHandler");
const Product = require("../models/Product");
const { requestReorderPoint } = require("../services/aiService");

// @route GET /api/reorder/:productId/suggest
// Returns a suggestion only — does NOT change the product. The manager
// reviews it and explicitly applies it via the endpoint below. This mirrors
// the change-management approach from the project proposal: AI augments
// the manager's decision, it doesn't override it silently.
const suggestReorderPoint = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId).populate("supplier", "leadTimeDays");

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const leadTimeDays = product.supplier?.leadTimeDays || 7;
  const suggestion = await requestReorderPoint(product._id.toString(), leadTimeDays);

  res.json({
    product: { _id: product._id, sku: product.sku, name: product.name },
    current: { reorderPoint: product.reorderPoint, safetyStock: product.safetyStock },
    suggested: suggestion,
    leadTimeDaysUsed: leadTimeDays,
  });
});

// @route PUT /api/reorder/:productId/apply  { reorderPoint, safetyStock }
const applyReorderPoint = asyncHandler(async (req, res) => {
  const { reorderPoint, safetyStock } = req.body;

  if (reorderPoint == null || safetyStock == null) {
    res.status(400);
    throw new Error("reorderPoint and safetyStock are required");
  }

  const product = await Product.findById(req.params.productId);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  product.reorderPoint = reorderPoint;
  product.safetyStock = safetyStock;
  await product.save();

  res.json(product);
});

module.exports = { suggestReorderPoint, applyReorderPoint };