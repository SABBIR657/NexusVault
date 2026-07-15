const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier" },
    unitPrice: { type: Number, required: true, min: 0 },
    unitOfMeasure: { type: String, default: "pcs" }, // pcs, kg, box, etc.
    reorderPoint: { type: Number, default: 10 },   // manager-set or AI-suggested
    safetyStock: { type: Number, default: 5 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Speeds up search/filter by name or SKU
productSchema.index({ name: "text", sku: "text" });

module.exports = mongoose.model("Product", productSchema);