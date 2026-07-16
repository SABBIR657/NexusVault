const tickerRows = [
  {
    sku: "SKU-10432",
    label: "Organic Rolled Oats",
    delta: "+128",
    dir: "up",
    wh: "WH-A",
  },
  {
    sku: "SKU-20981",
    label: "Cold Brew Concentrate",
    delta: "-42",
    dir: "down",
    wh: "WH-C",
  },
  {
    sku: "SKU-30217",
    label: "Sourdough Starter Kit",
    delta: "+16",
    dir: "up",
    wh: "WH-B",
  },
  {
    sku: "SKU-11209",
    label: "Free-Range Eggs (12pk)",
    delta: "-89",
    dir: "down",
    wh: "WH-A",
  },
  {
    sku: "SKU-40556",
    label: "Basmati Rice 5kg",
    delta: "+240",
    dir: "up",
    wh: "WH-D",
  },
  {
    sku: "SKU-22187",
    label: "Greek Yoghurt Tub",
    delta: "-31",
    dir: "down",
    wh: "WH-B",
  },
];

function TickerRow({ row }) {
  return (
    <div className="flex items-center justify-between border-b border-surface px-5 py-3 font-mono text-xs">
      <span className="text-mutedDark">{row.sku}</span>
      <span className="flex-1 truncate px-3 text-gray-100">{row.label}</span>
      <span className="text-mutedDark">{row.wh}</span>
      <span
        className={
          row.dir === "up"
            ? "font-medium text-stock-up"
            : "font-medium text-stock-down"
        }
      >
        {row.delta}
      </span>
    </div>
  );
}

export default function AuthLayout({ title, subtitle, children }) {
  const doubled = [...tickerRows, ...tickerRows];

  return (
    <div className="flex min-h-screen font-body">
      {/* Left brand panel — hidden on small screens */}
      <div className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-ink lg:flex">
        <div className="relative z-10 p-10">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-signal font-display text-sm font-bold text-ink">
              N
            </div>
            <span className="font-display text-lg font-semibold text-blue-900">
              NexusVault
            </span>
          </div>
          <h1 className="mt-16 max-w-sm font-display text-3xl font-semibold leading-tight text-red-600">
            Know what's on the shelf before it's empty.
          </h1>
          <p className="mt-4 max-w-sm text-sm text-mutedDark">
            Real-time stock, AI-driven reorder points, and anomaly alerts across
            every warehouse.
          </p>
        </div>

        {/* Ticker */}
        <div className="relative z-10 h-64 overflow-hidden border-t border-surface bg-surface">
          <div className="animate-ticker">
            {doubled.map((row, i) => (
              <TickerRow row={row} key={i} />
            ))}
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex w-full flex-1 items-center justify-center bg-paper px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded bg-signal font-display text-sm font-bold text-ink">
                N
              </div>
              <span className="font-display text-lg font-semibold text-ink">
                NexusVault
              </span>
            </div>
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            {title}
          </h2>
          {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
