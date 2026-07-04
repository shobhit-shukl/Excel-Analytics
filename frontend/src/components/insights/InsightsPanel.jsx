import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart2,
  Copy,
  Gem,
  Lightbulb,
  PieChart,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import ScoreGauge from '@/components/dashboard/ScoreGauge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNumber } from '@/lib/utils';

const TYPE_ICONS = {
  overview: BarChart2,
  statistic: BarChart2,
  category: PieChart,
  trend: TrendingUp,
  growth: ArrowUpRight,
  alert: AlertTriangle,
  outlier: AlertTriangle,
  quality: Copy,
  rare: Gem,
};

/**
 * AI Insights tab: score gauges, insight cards, suggestions,
 * predictions, top/bottom records and most-frequent values.
 */
export default function InsightsPanel({ analytics, insights }) {
  if (!insights?.insights) {
    return <p className="py-16 text-center text-muted-foreground">No insights available for this file.</p>;
  }

  const { scores, suggestions, predictions } = insights;

  return (
    <div className="space-y-5">
      {/* Scores */}
      <Card className="animate-fade-in-up">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> AI Scores
          </CardTitle>
          <CardDescription>Automatically computed from statistics, trends and data quality</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-around gap-6">
          <ScoreGauge score={scores?.businessHealth} label="Business Health" />
          <ScoreGauge score={scores?.performance} label="Performance" />
          <ScoreGauge score={scores?.dataQuality} label="Data Quality" />
        </CardContent>
      </Card>

      {/* Insight cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {insights.insights.map((insight, i) => {
          const Icon = TYPE_ICONS[insight.type] || Lightbulb;
          const isAlert = insight.type === 'alert' || insight.type === 'outlier';
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.4) }}
            >
              <Card className="h-full">
                <CardContent className="flex gap-3 p-4">
                  <div className={`mt-0.5 rounded-md p-2 ${isAlert ? 'bg-destructive/10 text-destructive' : 'bg-accent text-accent-foreground'}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{insight.title}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{insight.text}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Suggestions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-primary" /> AI Suggestions
          </CardTitle>
          <CardDescription>Business recommendations generated from the data</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2.5">
            {suggestions?.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {s}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Predictions */}
      {predictions?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Predictions
            </CardTitle>
            <CardDescription>Linear-trend projections — directional guidance, not guarantees</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {predictions.map((p, i) => (
              <div key={i} className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <p className="truncate text-sm font-medium" title={p.metric}>{p.metric}</p>
                  {p.direction === 'upward' ? (
                    <ArrowUpRight className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4 text-destructive" />
                  )}
                </div>
                <p className="tabular-nums mt-1 text-xl font-semibold">{formatNumber(p.predictedValue)}</p>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  {p.period}
                  <Badge variant={p.confidence === 'high' ? 'success' : p.confidence === 'medium' ? 'warning' : 'secondary'}>
                    {p.confidence} confidence
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Top / bottom records */}
      {analytics?.topRecords?.length > 0 && (
        <div className="grid gap-4 xl:grid-cols-2">
          <RecordsTable title={`Top 10 by ${analytics.summary.primaryNumericColumn}`} rows={analytics.topRecords} />
          <RecordsTable title={`Bottom 10 by ${analytics.summary.primaryNumericColumn}`} rows={analytics.bottomRecords} />
        </div>
      )}

      {/* Frequent values */}
      {analytics?.categoryStats?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Most frequent values</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {analytics.categoryStats.slice(0, 4).map((c) => (
              <div key={c.column}>
                <p className="mb-1.5 text-sm font-medium">{c.column}</p>
                <div className="space-y-1">
                  {c.topValues.slice(0, 5).map((v) => (
                    <div key={v.value} className="flex items-center gap-2 text-sm">
                      <div className="h-2 rounded-full bg-primary/70" style={{ width: `${Math.max(8, (v.count / c.topValues[0].count) * 120)}px` }} />
                      <span className="truncate text-muted-foreground">{v.value}</span>
                      <span className="tabular-nums ml-auto font-medium">{formatNumber(v.count)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function RecordsTable({ title, rows }) {
  if (!rows?.length) return null;
  const cols = Object.keys(rows[0]).slice(0, 5);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              {cols.map((c) => <TableHead key={c}>{c}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={i}>
                {cols.map((c) => (
                  <TableCell key={c} className="max-w-40 truncate tabular-nums">
                    {r[c] === null || r[c] === undefined ? '—' : String(r[c])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
