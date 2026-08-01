const asyncHandler = require("../middleware/asyncHandler");
const Forecast = require("../models/Forecast");
const { requestForecast } = require("../services/aiService");

const CACHE_TTL_HOURS = 12; // don't re-run the model more than roughly twice a day per product

// @route GET /api/forecast/:productId?horizon=7
const getForecast = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const horizonDays = Math.min(parseInt(req.query.horizon) || 7, 90);

  const existing = await Forecast.findOne({ product: productId, horizonDays }).sort({ generatedAt: -1 });

  const isFresh =
    existing && Date.now() - new Date(existing.generatedAt).getTime() < CACHE_TTL_HOURS * 60 * 60 * 1000;

  if (isFresh) {
    return res.json({ ...existing.toObject(), cached: true });
  }

  let result;
  try {
    result = await requestForecast(productId, horizonDays);
  } catch (err) {
    // If the ML service is down/unreachable, fall back to a stale cached forecast
    // rather than failing the whole request outright.
    if (existing) {
      return res.json({ ...existing.toObject(), cached: true, stale: true });
    }
    res.status(503);
    throw new Error("Forecasting service is unavailable and no cached forecast exists");
  }

  const saved = await Forecast.findOneAndUpdate(
    { product: productId, horizonDays },
    {
      product: productId,
      horizonDays,
      predictedDemand: result.predictions.map((p) => ({ date: new Date(p.date), units: p.units })),
      modelVersion: result.modelVersion,
      generatedAt: result.generatedAt,
    },
    { upsert: true, new: true }
  );

  res.json({ ...saved.toObject(), cached: false });
});

module.exports = { getForecast };