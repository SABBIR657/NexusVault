import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import AppLayout from "../components/AppLayout";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import StockMovementModal from "../components/StockMovementModal";
import { useStockQuery } from "../hooks/useStock";
import { useWarehousesQuery } from "../hooks/useWarehouses";
import useStockSocket from "../hooks/useStockSocket";
import useAuthStore from "../store/authStore";

const CAN_MOVE_STOCK = ["super_admin", "inventory_manager", "warehouse_staff"];

export default function Stock() {
  useStockSocket(); // live updates across tabs

  const { user } = useAuthStore();
  const canMove = CAN_MOVE_STOCK.includes(user?.role);

  const [page, setPage] = useState(1);
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [movingRow, setMovingRow] = useState(null); // { productId, productName } or null

  const { data: warehouses } = useWarehousesQuery();
  const { data, isLoading, isError, error } = useStockQuery({
    page,
    limit: 10,
    ...(warehouseFilter && { warehouse: warehouseFilter }),
  });

  const isLow = (row) => row.quantity <= (row.product?.reorderPoint ?? 0);

  return (
    <AppLayout title="Stock">
      <div className="rounded-lg border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line p-4">
          <select
            value={warehouseFilter}
            onChange={(e) => {
              setWarehouseFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
          >
            <option value="">All warehouses</option>
            {warehouses?.map((w) => (
              <option key={w._id} value={w._id}>
                {w.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted">Sorted by lowest quantity first</p>
        </div>

        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted">Loading stock…</p>
        ) : isError ? (
          <p className="p-8 text-center text-sm text-stock-down">
            {error?.response?.data?.message || "Failed to load stock"}
          </p>
        ) : data.data.length === 0 ? (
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
                {canMove && <th className="px-5 py-3 font-medium"></th>}
              </tr>
            </thead>
            <tbody>
              {data.data.map((row) => (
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
                  {canMove && (
                    <td className="px-5 py-3">
                      <button
                        onClick={() =>
                          setMovingRow({
                            productId: row.product?._id,
                            productName: row.product?.name,
                          })
                        }
                        className="flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink transition hover:border-signal"
                      >
                        <ArrowLeftRight size={13} />
                        Move
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {data && (
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            onPageChange={setPage}
          />
        )}
      </div>

      {movingRow && (
        <StockMovementModal
          productId={movingRow.productId}
          productName={movingRow.productName}
          onClose={() => setMovingRow(null)}
        />
      )}
    </AppLayout>
  );
}
