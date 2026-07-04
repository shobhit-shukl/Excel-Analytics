import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { getSeriesColors } from '@/lib/chartColors';
import { useTheme } from '@/hooks/useTheme';

/**
 * Donut chart. Data is pre-folded to ≤8 slices so hues map to the
 * fixed categorical order; a 2px surface gap separates segments.
 */
export default function PieChartView({ data }) {
  const { isDark } = useTheme();
  const colors = getSeriesColors(isDark);

  return (
    <ResponsiveContainer width="100%" height={340}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="52%"
          outerRadius="80%"
          paddingAngle={2}
          stroke="hsl(var(--card))"
          strokeWidth={2}
        >
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={colors[Math.min(i, colors.length - 1)]} />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip />} />
        <Legend
          verticalAlign="bottom"
          iconType="circle"
          iconSize={8}
          formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
