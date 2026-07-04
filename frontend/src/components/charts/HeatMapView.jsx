import { useState } from 'react';
import { correlationColor } from '@/lib/chartColors';
import { useTheme } from '@/hooks/useTheme';

/**
 * Correlation heat map: diverging blue↔red with a neutral midpoint.
 * Expects the analytics engine's matrix:
 * [{ column, values: [{ column, value }] }]
 */
export default function HeatMapView({ matrix }) {
  const { isDark } = useTheme();
  const [hovered, setHovered] = useState(null);

  if (!matrix?.length) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Need at least two numeric columns for a heat map.</p>;
  }

  const cols = matrix.map((m) => m.column);

  return (
    <div className="overflow-x-auto">
      <table className="mx-auto border-separate" style={{ borderSpacing: 2 }}>
        <thead>
          <tr>
            <th />
            {cols.map((c) => (
              <th key={c} className="max-w-24 truncate px-1 pb-1 text-xs font-medium text-muted-foreground" title={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row) => (
            <tr key={row.column}>
              <td className="max-w-32 truncate pr-2 text-right text-xs font-medium text-muted-foreground" title={row.column}>
                {row.column}
              </td>
              {row.values.map((cell) => {
                const key = `${row.column}|${cell.column}`;
                return (
                  <td
                    key={key}
                    className="relative h-11 w-11 cursor-default rounded-sm text-center align-middle"
                    style={{ background: correlationColor(cell.value, isDark) }}
                    onMouseEnter={() => setHovered(key)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <span
                      className="text-[10px] font-medium tabular-nums"
                      style={{ color: Math.abs(cell.value) > 0.55 ? '#ffffff' : isDark ? '#c3c2b7' : '#52514e' }}
                    >
                      {cell.value.toFixed(2)}
                    </span>
                    {hovered === key && (
                      <div className="absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded border bg-card px-2 py-1 text-xs shadow-md">
                        {row.column} × {cell.column}: <b>{cell.value.toFixed(2)}</b>
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Pearson correlation · <span style={{ color: '#2a78d6' }}>■</span> negative · neutral ≈ 0 ·{' '}
        <span style={{ color: '#d03b3b' }}>■</span> positive
      </p>
    </div>
  );
}
