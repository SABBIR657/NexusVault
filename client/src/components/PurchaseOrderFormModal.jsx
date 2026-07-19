import { useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useWarehousesQuery } from "../hooks/useWarehouses";
import { fetchSuppliers } from "../api/supplierApi";
import { fetchProducts } from "../api/productApi";
import { createPurchaseOrder } from "../api/purchaseOrderApi";
import { useQuery } from "@tanstack/react-query";

const emptyLine = () => ({ product: "", quantity: 1, unitPrice: "" });

export default function PurchaseOrderFormModal({ onClose }) {
  const queryClient = useQueryClient();
  const { data: warehouses } = useWarehousesQuery();
  const { data: suppliers } = useQuery({
    queryKey: ["suppliers"],
    queryFn: fetchSuppliers,
  });
  // limit=100 here so the product dropdown has real options without paginating — fine at this scale,
  // revisit with a searchable async-select if the catalogue grows past a few hundred SKUs
  const { data: productsRes } = useQuery({
    queryKey: ["products", { limit: 100 }],
    queryFn: () => fetchProducts({ limit: 100 }),
  });
  const products = productsRes?.data ?? [];

  const [supplier, setSupplier] = useState("");
  const [warehouse, setWarehouse] = useState("");
  const [expectedDelivery, setExpectedDelivery] = useState("");
  const [lines, setLines] = useState([emptyLine()]);
  const [submitting, setSubmitting] = useState(false);

  const updateLine = (index, field, value) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, [field]: value } : line)),
    );
  };

  const addLine = () => setLines((prev) => [...prev, emptyLine()]);

  const removeLine = (index) => {
    setLines((prev) =>
      prev.length === 1 ? prev : prev.filter((_, i) => i !== index),
    );
  };

  // Auto-fill unit price from the product's catalogue price when a product is picked,
  // so the manager isn't retyping a number that's already in the system.
  const handleProductChange = (index, productId) => {
    const product = products.find((p) => p._id === productId);
    setLines((prev) =>
      prev.map((line, i) =>
        i === index
          ? {
              ...line,
              product: productId,
              unitPrice: product?.unitPrice ?? line.unitPrice,
            }
          : line,
      ),
    );
  };

  const total = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    const items = lines
      .filter((l) => l.product && l.quantity > 0)
      .map((l) => ({
        product: l.product,
        quantity: Number(l.quantity),
        unitPrice: Number(l.unitPrice) || 0,
      }));

    if (items.length === 0) {
      toast.error("Add at least one valid line item");
      return;
    }

    setSubmitting(true);
    try {
      await createPurchaseOrder({
        supplier,
        warehouse,
        items,
        ...(expectedDelivery && { expectedDelivery }),
      });
      queryClient.invalidateQueries({ queryKey: ["purchaseOrders"] });
      toast.success("Purchase order created as draft");
      onClose();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to create purchase order",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-ink">
            New purchase order
          </h3>
          <button
            onClick={onClose}
            className="text-muted transition hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                Supplier
              </label>
              <select
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                required
                className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
              >
                <option value="">Select…</option>
                {suppliers?.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                Warehouse
              </label>
              <select
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value)}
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

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Expected delivery (optional)
            </label>
            <input
              type="date"
              value={expectedDelivery}
              onChange={(e) => setExpectedDelivery(e.target.value)}
              className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            />
          </div>

          {/* Line items */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium uppercase tracking-wide text-muted">
                Line items
              </label>
              <button
                type="button"
                onClick={addLine}
                className="flex items-center gap-1 text-xs font-medium text-ink underline decoration-signal decoration-2 underline-offset-2"
              >
                <Plus size={13} /> Add line
              </button>
            </div>

            <div className="space-y-2">
              {lines.map((line, i) => (
                <div key={i} className="flex items-center gap-2">
                  <select
                    value={line.product}
                    onChange={(e) => handleProductChange(i, e.target.value)}
                    required
                    className="flex-1 rounded-md border border-line px-2.5 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
                  >
                    <option value="">Select product…</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.sku} — {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={line.quantity}
                    onChange={(e) => updateLine(i, "quantity", e.target.value)}
                    required
                    className="w-20 rounded-md border border-line px-2.5 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Price"
                    value={line.unitPrice}
                    onChange={(e) => updateLine(i, "unitPrice", e.target.value)}
                    className="w-24 rounded-md border border-line px-2.5 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
                  />
                  <button
                    type="button"
                    onClick={() => removeLine(i)}
                    disabled={lines.length === 1}
                    className="text-muted transition hover:text-stock-down disabled:opacity-30"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <p className="mt-3 text-right text-sm text-ink">
              Total:{" "}
              <span className="font-mono font-semibold">
                ${total.toFixed(2)}
              </span>
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-line py-2.5 text-sm font-medium text-ink transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-md bg-yellow-300 py-2.5 text-sm font-medium text-black transition hover:bg-ink/90 disabled:opacity-50"
            >
              {submitting ? "Creating…" : "Create as draft"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
