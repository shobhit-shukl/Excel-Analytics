import { formatNumber } from '@/lib/utils';

/**
 * Shared Recharts tooltip — card surface, ink-colored text,
 * a colored swatch carries series identity (text never wears series color).
 */
export default function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-md">
      {label !== undefined && (
        <p className="mb-1 font-medium text-foreground">{labelFormatter ? labelFormatter(label) : label}</p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: entry.color || entry.payload?.fill }} />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="tabular-nums font-medium text-foreground">{formatNumber(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}
