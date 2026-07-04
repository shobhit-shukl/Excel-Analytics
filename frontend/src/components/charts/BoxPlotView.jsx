import { useState } from 'react';
import { seriesColor } from '@/lib/chartColors';
import { formatNumber } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';

/**
 * Horizontal box plot rendered as plain SVG (Recharts has no box mark).
 * Expects the precomputed five-number summary from the analytics engine:
 * { min, q1, median, q3, max, outliers[] }
 */
export default function BoxPlotView({ stats, label }) {
  const { isDark } = useTheme();
  const [hover, setHover] = useState(false);
  if (!stats) return null;

  const color = seriesColor(0, isDark);
  const W = 640;
  const H = 180;
  const PAD = 56;
  const cy = 78;

  const lo = Math.min(stats.min, ...(stats.outliers || []));
  const hi = Math.max(stats.max, ...(stats.outliers || []));
  const span = hi - lo || 1;
  const x = (v) => PAD + ((v - lo) / span) * (W - PAD * 2);

  const ticks = [lo, lo + span * 0.25, lo + span * 0.5, lo + span * 0.75, hi];

  return (
    <div className="w-full overflow-x-auto" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[480px]" role="img" aria-label={`Box plot of ${label}`}>
        {/* axis + ticks */}
        <line x1={PAD} x2={W - PAD} y1={H - 36} y2={H - 36} stroke="var(--chart-grid)" />
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={x(t)} x2={x(t)} y1={H - 40} y2={H - 32} stroke="var(--chart-axis)" />
            <text x={x(t)} y={H - 18} textAnchor="middle" fontSize="11" fill="var(--chart-axis)">
              {formatNumber(t)}
            </text>
          </g>
        ))}

        {/* whiskers */}
        <line x1={x(stats.min)} x2={x(stats.q1)} y1={cy} y2={cy} stroke={color} strokeWidth="2" />
        <line x1={x(stats.q3)} x2={x(stats.max)} y1={cy} y2={cy} stroke={color} strokeWidth="2" />
        <line x1={x(stats.min)} x2={x(stats.min)} y1={cy - 12} y2={cy + 12} stroke={color} strokeWidth="2" />
        <line x1={x(stats.max)} x2={x(stats.max)} y1={cy - 12} y2={cy + 12} stroke={color} strokeWidth="2" />

        {/* interquartile box */}
        <rect
          x={x(stats.q1)}
          y={cy - 24}
          width={Math.max(2, x(stats.q3) - x(stats.q1))}
          height={48}
          rx="4"
          fill={color}
          fillOpacity="0.22"
          stroke={color}
          strokeWidth="2"
        />

        {/* median */}
        <line x1={x(stats.median)} x2={x(stats.median)} y1={cy - 24} y2={cy + 24} stroke={color} strokeWidth="3" />

        {/* outliers */}
        {(stats.outliers || []).map((o, i) => (
          <circle key={i} cx={x(o)} cy={cy} r="4" fill="none" stroke={color} strokeWidth="1.5" />
        ))}

        {/* value labels on hover */}
        {hover && (
          <>
            {[
              ['Min', stats.min],
              ['Q1', stats.q1],
              ['Median', stats.median],
              ['Q3', stats.q3],
              ['Max', stats.max],
            ].map(([name, v]) => (
              <text key={name} x={x(v)} y={cy - 32} textAnchor="middle" fontSize="11" fill="var(--chart-axis)">
                {name}: {formatNumber(v)}
              </text>
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
