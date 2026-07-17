import { useState } from "react";
import { X } from "lucide-react";
import { useCategoriesQuery } from "../hooks/useCategories";
import { useCreateProduct } from "../hooks/useProducts";

export default function ProductFormModal({ onClose }) {
  const { data: categories } = useCategoriesQuery();
  const createProduct = useCreateProduct();

  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "",
    unitPrice: "",
    reorderPoint: 10,
    safetyStock: 5,
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    createProduct.mutate(
      {
        ...form,
        unitPrice: Number(form.unitPrice),
        reorderPoint: Number(form.reorderPoint),
        safetyStock: Number(form.safetyStock),
      },
      { onSuccess: onClose },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-ink">
            New product
          </h3>
          <button
            onClick={onClose}
            className="text-muted transition hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                SKU
              </label>
              <input
                name="sku"
                value={form.sku}
                onChange={handleChange}
                required
                className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                Price
              </label>
              <input
                name="unitPrice"
                type="number"
                step="0.01"
                value={form.unitPrice}
                onChange={handleChange}
                required
                className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Name
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Category
            </label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
              className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            >
              <option value="">Select a category…</option>
              {categories?.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                Reorder point
              </label>
              <input
                name="reorderPoint"
                type="number"
                value={form.reorderPoint}
                onChange={handleChange}
                className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
                Safety stock
              </label>
              <input
                name="safetyStock"
                type="number"
                value={form.safetyStock}
                onChange={handleChange}
                className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
              />
            </div>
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
              disabled={createProduct.isPending}
              className="flex-1 rounded-md bg-amber-300 py-2.5 text-sm font-medium text-black transition hover:bg-ink/90 disabled:opacity-50"
            >
              {createProduct.isPending ? "Creating…" : "Create product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
