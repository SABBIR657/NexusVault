import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";
import AppLayout from "../components/AppLayout";
import { useForecastQuery } from "../hooks/useForecast";
import { useProductsQuery } from "../hooks/useProducts";

const HORIZONS = [7, 14, 30];

export default function Forecast() {
  const [productId, setProductId] = useState("");
  const [horizon, setHorizon] = useState(7);

  const { data: productsRes } = useProductsQuery({ limit: 100 });
  const products = productsRes?.data ?? [];

  const { data, isLoading, isError, error } = useForecastQuery(
    productId,
    horizon,
  );

  const chartData = data?.predictedDemand?.map((p) => ({
    date: new Date(p.date).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    units: p.units,
  }));

  return (
    <AppLayout title="Demand Forecast">
      <div className="rounded-lg border border-line bg-white p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Product
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            >
              <option value="">Select a product…</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Horizon
            </label>
            <select
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
              className="rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            >
              {HORIZONS.map((h) => (
                <option key={h} value={h}>
                  {h} days
                </option>
              ))}
            </select>
          </div>
        </div>

        {!productId ? (
          <p className="mt-8 text-center text-sm text-muted">
            Select a product to see its demand forecast.
          </p>
        ) : isLoading ? (
          <p className="mt-8 text-center text-sm text-muted">
            Generating forecast…
          </p>
        ) : isError ? (
          <p className="mt-8 text-center text-sm text-stock-down">
            {error?.response?.data?.message || "Failed to generate forecast"}
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted">
              <span>
                Model:{" "}
                <span className="font-mono font-medium text-ink">
                  {data.modelVersion === "arima"
                    ? "ARIMA"
                    : "Moving average (limited history)"}
                </span>
              </span>
              {data.cached && (
                <span className="rounded-full bg-gray-100 px-2 py-0.5">
                  Cached result
                </span>
              )}
              {data.stale && (
                <span className="rounded-full bg-stock-down/10 px-2 py-0.5 text-stock-down">
                  Forecasting service unreachable — showing last known forecast
                </span>
              )}
            </div>

            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#E4E6E2"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#5B6472" }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#5B6472" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #D7DBE0",
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="units"
                    stroke="#F5A623"
                    strokeWidth={2.5}
                    name="Predicted units sold"
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {data.modelVersion !== "arima" && (
              <p className="mt-3 text-xs text-muted">
                This product doesn't yet have enough transaction history for a
                full ARIMA forecast, so a simple historical-average estimate is
                shown instead. Accuracy improves automatically as more stock-out
                transactions accumulate.
              </p>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
