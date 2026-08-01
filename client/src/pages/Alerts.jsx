import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import AppLayout from "../components/AppLayout";
import StatusBadge from "../components/StatusBadge";
import { fetchAlerts, resolveAlert } from "../api/alertApi";

const SEVERITY_VARIANT = { high: "low", medium: "low", low: "ok" };

export default function Alerts() {
  const [resolvedFilter, setResolvedFilter] = useState("false");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["alerts", resolvedFilter],
    queryFn: () => fetchAlerts({ resolved: resolvedFilter }),
  });

  const handleResolve = async (id) => {
    try {
      await resolveAlert(id);
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success("Alert resolved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to resolve alert");
    }
  };

  return (
    <AppLayout title="Alerts">
      <div className="rounded-lg border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line p-4">
          <select
            value={resolvedFilter}
            onChange={(e) => setResolvedFilter(e.target.value)}
            className="rounded-md border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
          >
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
          </select>
        </div>

        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted">Loading alerts…</p>
        ) : data.data.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">No alerts here.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Message</th>
                <th className="px-5 py-3 font-medium">Severity</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((a) => (
                <tr
                  key={a._id}
                  className="border-b border-line last:border-0 hover:bg-gray-50"
                >
                  <td className="px-5 py-3 text-ink">
                    {a.type.replace("_", " ")}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-muted">
                    {a.product?.sku}
                  </td>
                  <td className="px-5 py-3 text-muted">{a.message}</td>
                  <td className="px-5 py-3">
                    <StatusBadge variant={SEVERITY_VARIANT[a.severity]}>
                      {a.severity}
                    </StatusBadge>
                  </td>
                  <td className="px-5 py-3">
                    {!a.resolved && (
                      <button
                        onClick={() => handleResolve(a._id)}
                        className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink transition hover:border-signal"
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AppLayout>
  );
}
