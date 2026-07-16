import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import AppLayout from "../components/AppLayout";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { fetchProducts } from "../api/productApi";
import { fetchCategories } from "../api/categoryApi";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadProducts(1);
    }, 300); // debounce search so we're not firing a request on every keystroke
    return () => clearTimeout(timeout);
  }, [search, categoryFilter]);

  const loadProducts = async (page) => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;

      const res = await fetchProducts(params);
      setProducts(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout title="Products">
      <div className="rounded-lg border border-line bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              placeholder="Search by name or SKU…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-line py-2 pl-9 pr-3 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <p className="p-8 text-center text-sm text-muted">
            Loading products…
          </p>
        ) : error ? (
          <p className="p-8 text-center text-sm text-stock-down">{error}</p>
        ) : products.length === 0 ? (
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
              {products.map((p) => (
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

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={loadProducts}
        />
      </div>
    </AppLayout>
  );
}
