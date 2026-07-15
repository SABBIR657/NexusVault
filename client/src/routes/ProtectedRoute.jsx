import { Navigate } from "react-router-dom";
import useAuthStore from "../store/authStore";

// Usage: <ProtectedRoute roles={["super_admin","inventory_manager"]}><Page/></ProtectedRoute>
// Omit "roles" to just require any logged-in user.
export default function ProtectedRoute({ children, roles }) {
  const { user, token } = useAuthStore();

  if (!token || !user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
