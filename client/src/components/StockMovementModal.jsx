import { useState } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useWarehousesQuery } from "../hooks/useWarehouses";
import { stockIn, stockOut, transferStock } from "../api/transactionApi";

const TABS = [
  { key: "stock_in", label: "Stock In" },
  { key: "stock_out", label: "Stock Out" },
  { key: "transfer", label: "Transfer" },
];

export default function StockMovementModal({
  productId,
  productName,
  onClose,
}) {
  const [tab, setTab] = useState("stock_in");
  const [form, setForm] = useState({
    warehouse: "",
    fromWarehouse: "",
    toWarehouse: "",
    quantity: "",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const { data: warehouses } = useWarehousesQuery();
  const queryClient = useQueryClient();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        product: productId,
        quantity: Number(form.quantity),
        note: form.note,
      };

      if (tab === "stock_in") {
        await stockIn({ ...payload, warehouse: form.warehouse });
      } else if (tab === "stock_out") {
        await stockOut({ ...payload, warehouse: form.warehouse });
      } else {
        await transferStock({
          ...payload,
          fromWarehouse: form.fromWarehouse,
          toWarehouse: form.toWarehouse,
        });
      }

      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      toast.success("Stock movement recorded");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record movement");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-gray-200 p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">
              Move stock
            </h3>
            <p className="text-sm text-muted">{productName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-muted transition hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-5 flex gap-1 rounded-md bg-gray-100 p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`flex-1 rounded px-3 py-1.5 text-sm font-medium transition ${
                tab === t.key
                  ? "bg-blue-300 text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === "transfer" ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                  From
                </label>
                <select
                  name="fromWarehouse"
                  value={form.fromWarehouse}
                  onChange={handleChange}
                  required
                  className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
                >
                  <option value="">Select…</option>
                  {warehouses?.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                  To
                </label>
                <select
                  name="toWarehouse"
                  value={form.toWarehouse}
                  onChange={handleChange}
                  required
                  className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
                >
                  <option value="">Select…</option>
                  {warehouses?.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                Warehouse
              </label>
              <select
                name="warehouse"
                value={form.warehouse}
                onChange={handleChange}
                required
                className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
              >
                <option value="">Select…</option>
                {warehouses?.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Quantity
            </label>
            <input
              name="quantity"
              type="number"
              min="1"
              value={form.quantity}
              onChange={handleChange}
              required
              className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Note (optional)
            </label>
            <input
              name="note"
              value={form.note}
              onChange={handleChange}
              className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-yellow-400 py-2.5 text-sm font-medium text-black transition hover:bg-ink/90 disabled:opacity-50"
          >
            {submitting ? "Recording…" : "Record movement"}
          </button>
        </form>
      </div>
    </div>
  );
}
