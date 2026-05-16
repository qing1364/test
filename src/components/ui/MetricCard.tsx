import type { LucideIcon } from "lucide-react";

export function MetricCard({
  label,
  value,
  delta,
  icon: Icon
}: {
  label: string;
  value: string | number;
  delta?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="metric-card elevated">
      {Icon ? (
        <span className="metric-icon">
          <Icon size={18} />
        </span>
      ) : null}
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      {delta ? <p className="metric-delta">{delta}</p> : null}
    </div>
  );
}
