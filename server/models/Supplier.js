const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    contactEmail: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    leadTimeDays: { type: Number, default: 7 }, // avg days from PO to delivery
    rating: { type: Number, min: 0, max: 5, default: 3 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Supplier", supplierSchema);