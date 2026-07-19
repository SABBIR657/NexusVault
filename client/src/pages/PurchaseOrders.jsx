import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus } from "lucide-react";
import AppLayout from "../components/AppLayout";
import StatusBadge from "../components/StatusBadge";
import PurchaseOrderFormModal from "../components/PurchaseOrderFormModal";
import {
  fetchPurchaseOrders,
  updatePurchaseOrderStatus,
} from "../api/purchaseOrderApi";
import useAuthStore from "../store/authStore";

const CAN_MANAGE_POS = ["super_admin", "inventory_manager"];

const STATUS_VARIANT = {
  draft: "inactive",
  sent: "ok",
  confirmed: "ok",
  received: "active",
  closed: "inactive",
};

const NEXT_STATUS = {
  draft: "sent",
  sent: "confirmed",
  confirmed: "received",
  received: "closed",
};

export default function PurchaseOrders() {
  const { user } = useAuthStore();
  const canManage = CAN_MANAGE_POS.includes(user?.role);

  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["purchaseOrders", statusFilter],
    queryFn: () =>
      fetchPurchaseOrders(statusFilter ? { status: statusFilter } : {}),
  });

  const handleAdvance = async (order) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      await updatePurchaseOrderStatus(order._id, next);
      queryClient.invalidateQueries({ queryKey: ["purchaseOrders"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      toast.success(`Order moved to '${next}'`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  return (
    <AppLayout title="Purchase Orders">
      <div className="rounded-lg border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line p-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
          >
            <option value="">All statuses</option>
            {["draft", "sent", "confirmed", "received", "closed"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {canManage && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 rounded-md bg-ink px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-ink/90"
            >
              <Plus size={16} />
              New order
            </button>
          )}
        </div>

        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted">Loading orders…</p>
        ) : data.data.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            No purchase orders yet.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">Supplier</th>
                <th className="px-5 py-3 font-medium">Warehouse</th>
                <th className="px-5 py-3 font-medium">Items</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((o) => (
                <tr
                  key={o._id}
                  className="border-b border-line last:border-0 hover:bg-gray-50"
                >
                  <td className="px-5 py-3 font-medium text-ink">
                    {o.supplier?.name}
                  </td>
                  <td className="px-5 py-3 text-muted">{o.warehouse?.name}</td>
                  <td className="px-5 py-3 text-muted">
                    {o.items.length} line item(s)
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge variant={STATUS_VARIANT[o.status]}>
                      {o.status}
                    </StatusBadge>
                  </td>
                  <td className="px-5 py-3">
                    {NEXT_STATUS[o.status] && (
                      <button
                        onClick={() => handleAdvance(o)}
                        className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink transition hover:border-signal"
                      >
                        Mark as {NEXT_STATUS[o.status]}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <PurchaseOrderFormModal onClose={() => setShowModal(false)} />
      )}
    </AppLayout>
  );
}
