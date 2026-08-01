import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Boxes,
  LogOut,
  ClipboardList,
  TrendingUp,
  Bell,
  BarChart3,
  Users as UsersIcon,
} from "lucide-react";
import useAuthStore from "../store/authStore";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/products", label: "Products", icon: Package },
  { to: "/stock", label: "Stock", icon: Boxes },
  { to: "/purchase-orders", label: "Purchase Orders", icon: ClipboardList },
  { to: "/forecast", label: "Forecast", icon: TrendingUp },
  { to: "/alerts", label: "Alerts", icon: Bell },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/users", label: "All Users", icon: UsersIcon, roles: ["super_admin"] },
];

export default function AppLayout({ title, children }) {
  const { user, logout } = useAuthStore();
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user?.role),
  );

  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-[#F4F5F3]">
      {/* Sidebar */}
      <aside className="flex w-60 flex-col justify-between bg-ink">
        <div>
          <div className="flex items-center gap-2 px-6 py-6">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-signal font-display text-sm font-bold text-ink">
              N
            </div>
            <span className="font-display text-lg font-semibold text-blue-600">
              NexusVault
            </span>
          </div>

          <nav className="mt-4 flex flex-col gap-1 px-3">
            {visibleNavItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-white/10 text-blue-800"
                      : "text-mutedDark hover:bg-white/5 hover:text-blue-500"
                  }`
                }
              >
                <Icon size={18} strokeWidth={2} />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-medium text-blue-500">
              {user?.name}
            </p>
            <p className="text-xs capitalize text-mutedDark">
              {user?.role?.replace("_", " ")}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full bg-red-500  items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-mutedDark transition hover:bg-red-300 hover:text-white "
          >
            <LogOut size={16} />
            Log out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center border-b border-line bg-white px-8">
          <h1 className="font-display text-lg font-semibold text-ink">
            {title}
          </h1>
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
