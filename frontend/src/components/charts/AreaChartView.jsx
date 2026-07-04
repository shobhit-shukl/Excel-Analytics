import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { seriesColor } from '@/lib/chartColors';
import { formatNumber } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';

/** Single-series area chart with a soft gradient fill. */
export default function AreaChartView({ data, yLabel = 'Value' }) {
  const { isDark } = useTheme();
  const color = seriesColor(0, isDark);

  return (
    <ResponsiveContainer width="100%" height={340}>
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 4 }}>
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.28} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'var(--chart-grid)' }} interval="preserveStartEnd" minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={formatNumber} width={56} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '3 3' }} />
        <Area
          type="monotone"
          dataKey="value"
          name={yLabel}
          stroke={color}
          strokeWidth={2}
          fill="url(#areaFill)"
          activeDot={{ r: 5, strokeWidth: 2, stroke: 'hsl(var(--card))' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
