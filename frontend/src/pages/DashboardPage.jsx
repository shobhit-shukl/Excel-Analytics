import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  Columns3,
  Database,
  FileSpreadsheet,
  FileWarning,
  Sigma,
  Star,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StatCard, { StatCardSkeleton } from '@/components/dashboard/StatCard';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/hooks/useAuth';
import { getDashboard } from '@/services/analyticsService';
import { formatDate, formatNumber } from '@/lib/utils';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading } = useFetch(getDashboard, []);
  const stats = data?.stats;

  const avgOfAverages = stats?.averageValues?.length
    ? stats.averageValues.reduce((acc, a) => acc + a.mean, 0) / stats.averageValues.length
    : null;

  const cards = stats
    ? [
        { icon: Database, label: 'Total Records', value: formatNumber(stats.totalRecords) },
        { icon: Columns3, label: 'Total Columns', value: formatNumber(stats.totalColumns) },
        { icon: FileSpreadsheet, label: 'Uploaded Files', value: formatNumber(stats.uploadedFiles) },
        { icon: FileWarning, label: 'Missing Values', value: formatNumber(stats.missingValues) },
        {
          icon: Sigma,
          label: 'Average Value',
          value: avgOfAverages === null ? '—' : formatNumber(avgOfAverages),
          hint: stats.averageValues[0] ? `e.g. ${stats.averageValues[0].column}: ${formatNumber(stats.averageValues[0].mean)}` : undefined,
        },
        {
          icon: ArrowUpRight,
          label: 'Highest Value',
          value: stats.highestValue ? formatNumber(stats.highestValue.value) : '—',
          hint: stats.highestValue ? `${stats.highestValue.column} · ${stats.highestValue.file}` : undefined,
        },
        {
          icon: ArrowDownRight,
          label: 'Lowest Value',
          value: stats.lowestValue ? formatNumber(stats.lowestValue.value) : '—',
          hint: stats.lowestValue ? `${stats.lowestValue.column} · ${stats.lowestValue.file}` : undefined,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="text-sm text-muted-foreground">Here's what's happening across your datasets.</p>
        </div>
        <Link to="/upload">
          <Button>
            <Upload /> Upload spreadsheet
          </Button>
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 7 }).map((_, i) => <StatCardSkeleton key={i} />)
          : cards.map((c, i) => <StatCard key={c.label} index={i} {...c} />)}
      </div>

      {/* Recent uploads */}
      <Card>
        <CardHeader>
          <CardTitle>Recent uploads</CardTitle>
          <CardDescription>Jump back into a dataset</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          ) : data?.recentFiles?.length ? (
            <div className="divide-y">
              {data.recentFiles.map((f) => (
                <Link
                  key={f.id}
                  to={`/files/${f.id}`}
                  className="flex items-center gap-3 py-3 transition-colors hover:bg-muted/40"
                >
                  <FileSpreadsheet className="h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {f.displayName}
                      {f.favorite && <Star className="ml-1.5 inline h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatNumber(f.rowCount)} rows · {formatDate(f.createdAt)}
                    </p>
                  </div>
                  <Badge variant="secondary" className="uppercase">{f.fileType}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="text-muted-foreground">No files yet.</p>
              <Link to="/upload" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
                Upload your first spreadsheet →
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
