import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { seriesColor } from '@/lib/chartColors';
import { formatNumber } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';

/** Single-series bar chart: thin marks, rounded data-ends, recessive grid. */
export default function BarChartView({ data, yLabel = 'Value' }) {
  const { isDark } = useTheme();

  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'var(--chart-grid)' }} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} tickFormatter={formatNumber} width={56} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--chart-grid)', opacity: 0.4 }} />
        <Bar dataKey="value" name={yLabel} fill={seriesColor(0, isDark)} radius={[4, 4, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  );
}
