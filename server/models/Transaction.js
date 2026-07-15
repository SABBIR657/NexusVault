const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["stock_in", "stock_out", "transfer"], required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    fromWarehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse" }, // null for stock_in
    toWarehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse" },   // null for stock_out
    quantity: { type: Number, required: true, min: 1 },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    note: { type: String, trim: true },
  },
  { timestamps: true } // createdAt doubles as the transaction timestamp
);

module.exports = mongoose.model("Transaction", transactionSchema);