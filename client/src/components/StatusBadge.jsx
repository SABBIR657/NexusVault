const VARIANTS = {
  active: "bg-stock-up/10 text-stock-up",
  inactive: "bg-gray-200 text-muted",
  low: "bg-stock-down/10 text-stock-down",
  ok: "bg-stock-up/10 text-stock-up",
};

export default function StatusBadge({ children, variant = "active" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${VARIANTS[variant]}`}
    >
      {children}
    </span>
  );
}
