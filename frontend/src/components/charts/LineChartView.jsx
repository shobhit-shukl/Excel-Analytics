import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { seriesColor } from '@/lib/chartColors';
import { formatNumber } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';

/** Single-series line chart: 2px stroke, crosshair-style hover with visible marker. */
export default function LineChartView({ data, yLabel = 'Value' }) {
  const { isDark } = useTheme();
  const color = seriesColor(0, isDark);

  return (
    <ResponsiveContainer width="100%" height={340}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'var(--chart-grid)' }} interval="preserveStartEnd" minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={formatNumber} width={56} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '3 3' }} />
        <Line
          type="monotone"
          dataKey="value"
          name={yLabel}
          stroke={color}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: 'hsl(var(--card))' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
