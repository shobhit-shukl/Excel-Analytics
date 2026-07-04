import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { seriesColor } from '@/lib/chartColors';
import { formatNumber } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';

/** Scatter plot of two numeric columns. */
export default function ScatterChartView({ data, xLabel = 'X', yLabel = 'Y' }) {
  const { isDark } = useTheme();

  return (
    <ResponsiveContainer width="100%" height={340}>
      <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: 4 }}>
        <CartesianGrid stroke="var(--chart-grid)" />
        <XAxis type="number" dataKey="x" name={xLabel} tickLine={false} axisLine={{ stroke: 'var(--chart-grid)' }} tickFormatter={formatNumber} domain={['auto', 'auto']} />
        <YAxis type="number" dataKey="y" name={yLabel} tickLine={false} axisLine={false} tickFormatter={formatNumber} width={56} domain={['auto', 'auto']} />
        <Tooltip content={<ChartTooltip />} cursor={{ strokeDasharray: '3 3', stroke: 'var(--chart-axis)' }} />
        <Scatter data={data} fill={seriesColor(0, isDark)} fillOpacity={0.7} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
