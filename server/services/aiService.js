const axios = require("axios");

const client = axios.create({
  baseURL: process.env.FORECAST_SERVICE_URL,
  timeout: 15000,
});

async function requestForecast(productId, horizonDays) {
  const { data } = await client.post("/forecast", { productId, horizonDays });
  return data;
}

async function requestReorderPoint(productId, leadTimeDays) {
  const { data } = await client.post("/reorder-point", { productId, leadTimeDays });
  return data;
}

async function requestAnomalyCheck(productId) {
  const { data } = await client.post("/anomaly-check", { productId });
  return data;
}

module.exports = { requestForecast, requestReorderPoint, requestAnomalyCheck };