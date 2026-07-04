import { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import BarChartView from './BarChartView';
import LineChartView from './LineChartView';
import AreaChartView from './AreaChartView';
import PieChartView from './PieChartView';
import ScatterChartView from './ScatterChartView';
import HistogramView from './HistogramView';
import BoxPlotView from './BoxPlotView';
import HeatMapView from './HeatMapView';
import RadarChartView from './RadarChartView';
import { aggregateByCategory, histogramData, pieData, scatterData, seriesData } from '@/lib/chartData';
import { exportChartPNG } from '@/lib/exportUtils';

const CHART_TYPES = [
  { value: 'bar', label: 'Bar Chart', needsX: true, needsY: true },
  { value: 'line', label: 'Line Chart', needsX: true, needsY: true },
  { value: 'area', label: 'Area Chart', needsX: true, needsY: true },
  { value: 'pie', label: 'Pie Chart', needsX: true, needsY: true },
  { value: 'scatter', label: 'Scatter Chart', needsX: true, needsY: true, numericX: true },
  { value: 'radar', label: 'Radar Chart', needsX: true, needsY: true },
  { value: 'histogram', label: 'Histogram', needsX: false, needsY: true },
  { value: 'box', label: 'Box Plot', needsX: false, needsY: true },
  { value: 'heatmap', label: 'Heat Map', needsX: false, needsY: false },
];

/**
 * Interactive chart configurator: pick chart type + X/Y axes, renders the
 * matching chart view, and exports the current chart as PNG.
 */
export default function ChartBuilder({ rows, columns, analytics }) {
  const numericCols = useMemo(() => columns.filter((c) => c.type === 'numeric').map((c) => c.name), [columns]);
  const allCols = useMemo(() => columns.map((c) => c.name), [columns]);

  const [type, setType] = useState('bar');
  const [xAxis, setXAxis] = useState(allCols[0] || '');
  const [yAxis, setYAxis] = useState(numericCols[0] || '');
  const chartRef = useRef(null);

  const config = CHART_TYPES.find((c) => c.value === type);

  const chartData = useMemo(() => {
    if (!rows?.length || !config) return null;
    switch (type) {
      case 'bar':
        return aggregateByCategory(rows, xAxis, yAxis);
      case 'line':
      case 'area':
        return seriesData(rows, xAxis, yAxis);
      case 'pie':
        return pieData(rows, xAxis, yAxis);
      case 'radar':
        return aggregateByCategory(rows, xAxis, yAxis, 8);
      case 'scatter':
        return scatterData(rows, xAxis, yAxis);
      case 'histogram':
        return histogramData(rows, yAxis);
      case 'box':
        return analytics?.numericStats?.find((s) => s.column === yAxis)?.boxPlot || null;
      case 'heatmap':
        return analytics?.correlationMatrix || [];
      default:
        return null;
    }
  }, [rows, type, xAxis, yAxis, analytics, config]);

  const handleExport = async () => {
    try {
      await exportChartPNG(chartRef.current, `${type}-chart`);
      toast.success('Chart exported as PNG');
    } catch (err) {
      toast.error('PNG export failed: ' + err.message);
    }
  };

  const renderChart = () => {
    if (!chartData || (Array.isArray(chartData) && !chartData.length)) {
      return <p className="py-16 text-center text-sm text-muted-foreground">Not enough data for this chart. Try different columns.</p>;
    }
    switch (type) {
      case 'bar':
        return <BarChartView data={chartData} yLabel={yAxis} />;
      case 'line':
        return <LineChartView data={chartData} yLabel={yAxis} />;
      case 'area':
        return <AreaChartView data={chartData} yLabel={yAxis} />;
      case 'pie':
        return <PieChartView data={chartData} />;
      case 'radar':
        return <RadarChartView data={chartData} yLabel={yAxis} />;
      case 'scatter':
        return <ScatterChartView data={chartData} xLabel={xAxis} yLabel={yAxis} />;
      case 'histogram':
        return <HistogramView data={chartData} />;
      case 'box':
        return <BoxPlotView stats={chartData} label={yAxis} />;
      case 'heatmap':
        return <HeatMapView matrix={chartData} />;
      default:
        return null;
    }
  };

  return (
    <Card className="animate-fade-in-up">
      <CardHeader className="flex-row flex-wrap items-end justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Chart Builder</CardTitle>
          <CardDescription>Pick a chart type and axes to visualize the data</CardDescription>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="chart-type">Chart Type</Label>
            <Select id="chart-type" value={type} onChange={(e) => setType(e.target.value)} className="w-40">
              {CHART_TYPES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>
          </div>

          {config?.needsX && (
            <div className="space-y-1.5">
              <Label htmlFor="x-axis">X Axis</Label>
              <Select id="x-axis" value={xAxis} onChange={(e) => setXAxis(e.target.value)} className="w-40">
                {(config.numericX ? numericCols : allCols).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
          )}

          {config?.needsY && (
            <div className="space-y-1.5">
              <Label htmlFor="y-axis">{type === 'histogram' || type === 'box' ? 'Column' : 'Y Axis'}</Label>
              <Select id="y-axis" value={yAxis} onChange={(e) => setYAxis(e.target.value)} className="w-40">
                {numericCols.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
          )}

          <Button variant="outline" onClick={handleExport}>
            <Download /> PNG
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div ref={chartRef} className="rounded-md bg-card">
          {numericCols.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">No numeric columns detected in this file.</p>
          ) : (
            renderChart()
          )}
        </div>
      </CardContent>
    </Card>
  );
}
