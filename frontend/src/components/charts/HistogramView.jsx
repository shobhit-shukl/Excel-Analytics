import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { seriesColor } from '@/lib/chartColors';
import { useTheme } from '@/hooks/useTheme';

/** Frequency distribution of one numeric column (pre-binned). */
export default function HistogramView({ data }) {
  const { isDark } = useTheme();

  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 4 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="range" tickLine={false} axisLine={{ stroke: 'var(--chart-grid)' }} interval="preserveStartEnd" angle={-20} height={48} textAnchor="end" />
        <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={48} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--chart-grid)', opacity: 0.4 }} />
        <Bar dataKey="count" name="Frequency" fill={seriesColor(0, isDark)} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
