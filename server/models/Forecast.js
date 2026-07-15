const mongoose = require("mongoose");

const forecastSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    horizonDays: { type: Number, required: true }, // e.g. 7, 14, 30
    predictedDemand: [{ date: Date, units: Number }],
    modelVersion: { type: String, default: "v1" },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Forecast", forecastSchema);