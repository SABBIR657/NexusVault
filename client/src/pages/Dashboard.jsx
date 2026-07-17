import { Link } from "react-router-dom";
import { Package, Boxes } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import AppLayout from "../components/AppLayout";
import useAuthStore from "../store/authStore";
import { useStockQuery } from "../hooks/useStock";

export default function Dashboard() {
  const { user } = useAuthStore();

  // Reuses the same stock endpoint, sorted lowest-first server-side —
  // first 5 results are exactly the "most at-risk" items.
  const { data, isLoading } = useStockQuery({ page: 1, limit: 5 });

  const chartData = data?.data.map((row) => ({
    name: row.product?.sku || "—",
    quantity: row.quantity,
    reorderPoint: row.product?.reorderPoint ?? 0,
  }));

  return (
    <AppLayout title="Dashboard">
      <p className="mb-6 text-sm text-muted">
        Welcome back, <span className="font-medium text-ink">{user?.name}</span>
        . Here's a quick way into your data.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          to="/products"
          className="flex items-center gap-4 rounded-lg border border-line bg-white p-5 transition hover:border-signal"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-signal/10 text-signal-dark">
            <Package size={20} />
          </div>
          <div>
            <p className="font-medium text-ink">Products</p>
            <p className="text-sm text-muted">
              Browse and search the catalogue
            </p>
          </div>
        </Link>

        <Link
          to="/stock"
          className="flex items-center gap-4 rounded-lg border border-line bg-white p-5 transition hover:border-signal"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-signal/10 text-signal-dark">
            <Boxes size={20} />
          </div>
          <div>
            <p className="font-medium text-ink">Stock</p>
            <p className="text-sm text-muted">Check levels across warehouses</p>
          </div>
        </Link>
      </div>

      <div className="mt-6 rounded-lg border border-line bg-white p-5">
        <h3 className="font-display text-sm font-semibold text-ink">
          Lowest stock items
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          The five products closest to a stockout right now
        </p>

        <div className="mt-4 h-64">
          {isLoading ? (
            <p className="flex h-full items-center justify-center text-sm text-muted">
              Loading chart…
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E4E6E2"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#5B6472" }}
                />
                <YAxis tick={{ fontSize: 11, fill: "#5B6472" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #D7DBE0",
                    fontSize: 12,
                  }}
                  labelStyle={{ fontWeight: 600, color: "#12161C" }}
                />
                <Bar
                  dataKey="quantity"
                  fill="#F5A623"
                  radius={[4, 4, 0, 0]}
                  name="Current stock"
                />
                <Bar
                  dataKey="reorderPoint"
                  fill="#D7DBE0"
                  radius={[4, 4, 0, 0]}
                  name="Reorder point"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
