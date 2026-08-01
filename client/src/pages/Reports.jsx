import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FileDown, FileSpreadsheet } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { fetchKpis, fetchDeadStock } from "../api/analyticsApi";
import { downloadStockPdf, downloadStockExcel } from "../api/reportApi";

function KpiCard({ label, value, sub }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-ink">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default function Reports() {
  const [days, setDays] = useState(30);
  const [downloading, setDownloading] = useState(null);

  const { data: kpis, isLoading: kpisLoading } = useQuery({
    queryKey: ["kpis", days],
    queryFn: () => fetchKpis(days),
  });

  const { data: deadStock, isLoading: deadStockLoading } = useQuery({
    queryKey: ["deadStock", days],
    queryFn: () => fetchDeadStock(days),
  });

  const handleDownload = async (type) => {
    setDownloading(type);
    try {
      if (type === "pdf") await downloadStockPdf();
      else await downloadStockExcel();
      toast.success(`${type.toUpperCase()} downloaded`);
    } catch (err) {
      toast.error("Download failed");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <AppLayout title="Reports & Analytics">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-md border border-line px-3 py-2 text-sm text-ink outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>

        <div className="flex gap-2">
          <button
            onClick={() => handleDownload("pdf")}
            disabled={downloading === "pdf"}
            className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink transition hover:border-signal disabled:opacity-50"
          >
            <FileDown size={15} />
            {downloading === "pdf" ? "Preparing…" : "Export PDF"}
          </button>
          <button
            onClick={() => handleDownload("excel")}
            disabled={downloading === "excel"}
            className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink transition hover:border-signal disabled:opacity-50"
          >
            <FileSpreadsheet size={15} />
            {downloading === "excel" ? "Preparing…" : "Export Excel"}
          </button>
        </div>
      </div>

      {kpisLoading ? (
        <p className="text-sm text-muted">Loading KPIs…</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <KpiCard
            label="Inventory Turnover"
            value={kpis.turnoverRate}
            sub={`units sold ÷ avg stock, ${days}d`}
          />
          <KpiCard
            label="Stockout Rate"
            value={`${kpis.stockoutRate}%`}
            sub={`${kpis.stockoutRecordCount} of ${kpis.totalStockRecords} records`}
          />
          <KpiCard
            label="Low Stock Records"
            value={kpis.lowStockRecordCount}
            sub="at or below reorder point"
          />
          <KpiCard
            label="Units Sold"
            value={kpis.unitsSoldInPeriod}
            sub={`last ${days} days`}
          />
        </div>
      )}

      <div className="mt-6 rounded-lg border border-line bg-white">
        <div className="border-b border-line p-4">
          <h3 className="font-display text-sm font-semibold text-ink">
            Dead Stock Report
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Products with stock on hand but no sales in the last {days} days —
            candidates to discount or discontinue.
          </p>
        </div>

        {deadStockLoading ? (
          <p className="p-8 text-center text-sm text-muted">Loading…</p>
        ) : deadStock.data.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            No dead stock found for this period.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">SKU</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Warehouse</th>
                <th className="px-5 py-3 font-medium">Qty on Hand</th>
                <th className="px-5 py-3 font-medium">Value Tied Up</th>
              </tr>
            </thead>
            <tbody>
              {deadStock.data.map((d, i) => (
                <tr
                  key={i}
                  className="border-b border-line last:border-0 hover:bg-gray-50"
                >
                  <td className="px-5 py-3 font-mono text-xs text-muted">
                    {d.product.sku}
                  </td>
                  <td className="px-5 py-3 font-medium text-ink">
                    {d.product.name}
                  </td>
                  <td className="px-5 py-3 text-muted">{d.warehouse.name}</td>
                  <td className="px-5 py-3 font-mono text-ink">{d.quantity}</td>
                  <td className="px-5 py-3 font-mono text-ink">
                    ${d.tiedUpValue.toFixed(2)}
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
