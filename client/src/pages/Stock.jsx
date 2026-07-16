import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { fetchStock } from "../api/stockApi";
import { fetchWarehouses } from "../api/warehouseApi";

export default function Stock() {
  const [stock, setStock] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchWarehouses()
      .then(setWarehouses)
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadStock(1);
  }, [warehouseFilter]);

  const loadStock = async (page) => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 10 };
      if (warehouseFilter) params.warehouse = warehouseFilter;

      const res = await fetchStock(params);
      setStock(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load stock");
    } finally {
      setLoading(false);
    }
  };

  const isLow = (row) => row.quantity <= (row.product?.reorderPoint ?? 0);

  return (
    <AppLayout title="Stock">
      <div className="rounded-lg border border-line bg-white">
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-line p-4">
          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="rounded-md border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
          >
            <option value="">All warehouses</option>
            {warehouses.map((w) => (
              <option key={w._id} value={w._id}>
                {w.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted">Sorted by lowest quantity first</p>
        </div>

        {/* Table */}
        {loading ? (
          <p className="p-8 text-center text-sm text-muted">Loading stock…</p>
        ) : error ? (
          <p className="p-8 text-center text-sm text-stock-down">{error}</p>
        ) : stock.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            No stock records match your filters.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">SKU</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Warehouse</th>
                <th className="px-5 py-3 font-medium">Quantity</th>
                <th className="px-5 py-3 font-medium">Reorder Pt.</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((row) => (
                <tr
                  key={row._id}
                  className="border-b border-line last:border-0 hover:bg-gray-50"
                >
                  <td className="px-5 py-3 font-mono text-xs text-muted">
                    {row.product?.sku}
                  </td>
                  <td className="px-5 py-3 font-medium text-ink">
                    {row.product?.name}
                  </td>
                  <td className="px-5 py-3 text-muted">
                    {row.warehouse?.name}
                  </td>
                  <td className="px-5 py-3 font-mono font-medium text-ink">
                    {row.quantity}
                  </td>
                  <td className="px-5 py-3 font-mono text-muted">
                    {row.product?.reorderPoint ?? "—"}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge variant={isLow(row) ? "low" : "ok"}>
                      {isLow(row) ? "Low Stock" : "OK"}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={loadStock}
        />
      </div>
    </AppLayout>
  );
}
