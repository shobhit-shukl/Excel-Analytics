import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { seriesColor } from '@/lib/chartColors';
import { useTheme } from '@/hooks/useTheme';

/** Radar chart over aggregated categories (≤8 spokes). */
export default function RadarChartView({ data, yLabel = 'Value' }) {
  const { isDark } = useTheme();
  const color = seriesColor(0, isDark);

  return (
    <ResponsiveContainer width="100%" height={340}>
      <RadarChart data={data} margin={{ top: 12, right: 24, bottom: 12, left: 24 }}>
        <PolarGrid stroke="var(--chart-grid)" />
        <PolarAngleAxis dataKey="name" tick={{ fontSize: 12 }} />
        <PolarRadiusAxis tick={{ fontSize: 10 }} stroke="var(--chart-grid)" />
        <Tooltip content={<ChartTooltip />} />
        <Radar name={yLabel} dataKey="value" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.25} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
