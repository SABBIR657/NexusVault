import useAuthStore from "../store/authStore";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">
          Inventory Dashboard
        </h1>
        <button
          onClick={handleLogout}
          className="rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
        >
          Logout
        </button>
      </div>
      <p className="mt-2 text-slate-500">
        Logged in as <span className="font-medium">{user?.name}</span> (
        {user?.role})
      </p>
    </div>
  );
}
