const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["low_stock", "anomaly", "expiry"], required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    warehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse" },
    severity: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    message: { type: String, trim: true },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Alert", alertSchema);