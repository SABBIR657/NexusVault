import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Trash2 } from "lucide-react";
import AppLayout from "../components/AppLayout";
import useAuthStore from "../store/authStore";
import { fetchUsers, updateUserRole, deleteUser } from "../api/userApi";

const ROLES = [
  "super_admin",
  "inventory_manager",
  "warehouse_staff",
  "supplier",
  "analyst",
];

export default function Users() {
  const { user: currentUser } = useAuthStore();
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState(null);

  const {
    data: users,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });

  // Client-side guard in case a non-admin lands here directly — the API
  // already blocks the request server-side, this just avoids a confusing blank page.
  if (currentUser?.role !== "super_admin") {
    return (
      <AppLayout title="All Users">
        <p className="text-sm text-muted">
          Only Super Admins can view this page.
        </p>
      </AppLayout>
    );
  }

  const handleRoleChange = async (id, role) => {
    setPendingId(id);
    try {
      await updateUserRole(id, role);
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("Role updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update role");
    } finally {
      setPendingId(null);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    setPendingId(id);
    try {
      await deleteUser(id);
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete user");
    } finally {
      setPendingId(null);
    }
  };

  return (
    <AppLayout title="All Users">
      <div className="rounded-lg border border-line bg-white">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted">Loading users…</p>
        ) : isError ? (
          <p className="p-8 text-center text-sm text-stock-down">
            {error?.response?.data?.message || "Failed to load users"}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Password Hash</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u._id === currentUser._id;
                return (
                  <tr
                    key={u._id}
                    className="border-b border-line last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-5 py-3 font-medium text-ink">
                      {u.name}{" "}
                      {isSelf && (
                        <span className="text-xs text-muted">(you)</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-muted">{u.email}</td>
                    <td
                      className="max-w-[220px] truncate px-5 py-3 font-mono text-xs text-muted"
                      title={u.password}
                    >
                      {u.password}
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={u.role}
                        disabled={isSelf || pendingId === u._id}
                        onChange={(e) =>
                          handleRoleChange(u._id, e.target.value)
                        }
                        className="rounded-md border border-line px-2 py-1 text-xs outline-none focus:border-signal focus:ring-2 focus:ring-signal/20 disabled:opacity-50"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3 text-muted">
                      {u.isActive ? "Active" : "Inactive"}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => handleDelete(u._id, u.name)}
                        disabled={isSelf || pendingId === u._id}
                        className="flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-stock-down transition hover:border-stock-down disabled:opacity-30"
                      >
                        <Trash2 size={13} />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </AppLayout>
  );
}
