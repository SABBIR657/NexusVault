import { useEffect, useState } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { suggestReorderPoint, applyReorderPoint } from "../api/reorderApi";

export default function ReorderSuggestionModal({ productId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    suggestReorderPoint(productId)
      .then(setData)
      .catch((err) =>
        toast.error(err.response?.data?.message || "Failed to get suggestion"),
      )
      .finally(() => setLoading(false));
  }, [productId]);

  const handleApply = async () => {
    setApplying(true);
    try {
      await applyReorderPoint(productId, {
        reorderPoint: data.suggested.reorderPoint,
        safetyStock: data.suggested.safetyStock,
      });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Reorder point updated");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to apply suggestion");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-ink">
            Reorder point suggestion
          </h3>
          <button
            onClick={onClose}
            className="text-muted transition hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-muted">
            Calculating suggestion…
          </p>
        ) : !data ? (
          <p className="py-8 text-center text-sm text-stock-down">
            Could not load a suggestion.
          </p>
        ) : data.suggested.reorderPoint == null ? (
          <p className="py-8 text-center text-sm text-muted">
            {data.suggested.note}
          </p>
        ) : (
          <>
            <p className="mb-4 text-sm text-muted">
              {data.product.sku} — {data.product.name} · lead time:{" "}
              {data.leadTimeDaysUsed} days
            </p>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-md border border-line p-3">
                <p className="text-xs uppercase tracking-wide text-muted">
                  Current
                </p>
                <p className="mt-1 font-mono text-lg text-ink">
                  {data.current.reorderPoint}
                </p>
                <p className="text-xs text-muted">
                  safety stock: {data.current.safetyStock}
                </p>
              </div>
              <div className="rounded-md border border-signal bg-signal/5 p-3">
                <p className="text-xs uppercase tracking-wide text-signal-dark">
                  Suggested
                </p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink">
                  {data.suggested.reorderPoint}
                </p>
                <p className="text-xs text-muted">
                  safety stock: {data.suggested.safetyStock}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-muted">
              Based on {data.suggested.dataPointsUsed} days of sales history —
              avg {data.suggested.avgDailyDemand} units/day (±
              {data.suggested.stdDailyDemand} std dev).
            </p>

            <div className="mt-5 flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 rounded-md border border-line py-2.5 text-sm font-medium text-ink transition hover:bg-gray-50"
              >
                Dismiss
              </button>
              <button
                onClick={handleApply}
                disabled={applying}
                className="flex-1 rounded-md bg-ink py-2.5 text-sm font-medium text-red-600 transition hover:bg-ink/90 disabled:opacity-50"
              >
                {applying ? "Applying…" : "Apply suggestion"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
