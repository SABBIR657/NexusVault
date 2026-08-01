const axios = require("axios");

const client = axios.create({
  baseURL: process.env.FORECAST_SERVICE_URL,
  timeout: 15000, // ARIMA fitting can take a couple seconds — don't time out too eagerly
});

async function requestForecast(productId, horizonDays) {
  const { data } = await client.post("/forecast", { productId, horizonDays });
  return data;
}

module.exports = { requestForecast };