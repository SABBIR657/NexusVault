import { Link } from "react-router-dom";
import { Package, Boxes } from "lucide-react";
import AppLayout from "../components/AppLayout";
import useAuthStore from "../store/authStore";

export default function Dashboard() {
  const { user } = useAuthStore();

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
    </AppLayout>
  );
}
