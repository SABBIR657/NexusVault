import { useState } from "react";
import { Search, Plus } from "lucide-react";
import AppLayout from "../components/AppLayout";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import ProductFormModal from "../components/ProductFormModal";
import { useProductsQuery } from "../hooks/useProducts";
import { useCategoriesQuery } from "../hooks/useCategories";
import useAuthStore from "../store/authStore";

const CAN_MANAGE_PRODUCTS = ["super_admin", "inventory_manager"];

export default function Products() {
  const { user } = useAuthStore();
  const canManage = CAN_MANAGE_PRODUCTS.includes(user?.role);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showModal, setShowModal] = useState(false);

  const { data: categories } = useCategoriesQuery();
  const { data, isLoading, isError, error } = useProductsQuery({
    page,
    limit: 10,
    ...(search && { search }),
    ...(categoryFilter && { category: categoryFilter }),
  });

  return (
    <AppLayout title="Products">
      <div className="rounded-lg border border-line bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative w-full max-w-xs">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                placeholder="Search by name or SKU…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-md border border-line py-2 pl-9 pr-3 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-md border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
            >
              <option value="">All categories</option>
              {categories?.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {canManage && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-ink px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-ink/90"
            >
              <Plus size={16} />
              Add product
            </button>
          )}
        </div>

        {/* Table */}
        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted">
            Loading products…
          </p>
        ) : isError ? (
          <p className="p-8 text-center text-sm text-stock-down">
            {error?.response?.data?.message || "Failed to load products"}
          </p>
        ) : data.data.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            No products match your filters.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">SKU</th>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Supplier</th>
                <th className="px-5 py-3 font-medium">Price</th>
                <th className="px-5 py-3 font-medium">Reorder Pt.</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((p) => (
                <tr
                  key={p._id}
                  className="border-b border-line last:border-0 hover:bg-gray-50"
                >
                  <td className="px-5 py-3 font-mono text-xs text-muted">
                    {p.sku}
                  </td>
                  <td className="px-5 py-3 font-medium text-ink">{p.name}</td>
                  <td className="px-5 py-3 text-muted">
                    {p.category?.name || "—"}
                  </td>
                  <td className="px-5 py-3 text-muted">
                    {p.supplier?.name || "—"}
                  </td>
                  <td className="px-5 py-3 font-mono text-ink">
                    ${p.unitPrice?.toFixed(2)}
                  </td>
                  <td className="px-5 py-3 font-mono text-muted">
                    {p.reorderPoint}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge variant={p.isActive ? "active" : "inactive"}>
                      {p.isActive ? "Active" : "Inactive"}
                    </StatusBadge>
                  </td>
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

      {showModal && <ProductFormModal onClose={() => setShowModal(false)} />}
    </AppLayout>
  );
}
