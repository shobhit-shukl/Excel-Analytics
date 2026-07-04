import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Brain,
  Download,
  FileText,
  Table2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import DataTable from '@/components/data/DataTable';
import ChartBuilder from '@/components/charts/ChartBuilder';
import InsightsPanel from '@/components/insights/InsightsPanel';
import ReportView from '@/components/insights/ReportView';
import ExportPanel from '@/components/insights/ExportPanel';
import { useFetch } from '@/hooks/useFetch';
import { getFile, getFileData } from '@/services/fileService';
import { apiError } from '@/services/api';
import { formatNumber } from '@/lib/utils';

const TABS = [
  { value: 'preview', label: 'Data Preview', icon: Table2 },
  { value: 'charts', label: 'Visualize', icon: BarChart3 },
  { value: 'insights', label: 'AI Insights', icon: Brain },
  { value: 'report', label: 'Report', icon: FileText },
  { value: 'export', label: 'Export', icon: Download },
];

export default function FileDetailPage() {
  const { id } = useParams();
  const [tab, setTab] = useState('preview');
  const { data, loading } = useFetch(() => getFile(id), [id]);

  // Full row set is fetched lazily, only when a tab that needs it opens
  const [allRows, setAllRows] = useState(null);
  const [rowsLoading, setRowsLoading] = useState(false);

  useEffect(() => {
    const needsRows = tab === 'charts' || tab === 'export';
    if (!needsRows || allRows || rowsLoading) return;
    setRowsLoading(true);
    getFileData(id, { page: 1, limit: 20000 })
      .then((res) => setAllRows(res.rows))
      .catch((err) => toast.error(apiError(err)))
      .finally(() => setRowsLoading(false));
  }, [tab, id, allRows, rowsLoading]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-10 w-96" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!data?.file) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-medium">File not found</p>
        <Link to="/files" className="text-sm text-primary hover:underline">← Back to files</Link>
      </div>
    );
  }

  const { file, analytics, insights } = data;

  return (
    <div className="space-y-5">
      <div>
        <Link to="/files" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> My Files
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{file.displayName}</h1>
          <Badge variant="secondary" className="uppercase">{file.fileType}</Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatNumber(file.rowCount)} rows · {file.columnCount} columns · sheet "{file.sheetName}"
          {file.missingValues > 0 && ` · ${formatNumber(file.missingValues)} missing values`}
          {file.duplicateRows > 0 && ` · ${formatNumber(file.duplicateRows)} duplicates`}
        </p>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'preview' && <DataTable fileId={id} columns={file.columns} />}

      {tab === 'charts' &&
        (rowsLoading || !allRows ? (
          <Skeleton className="h-96 w-full" />
        ) : (
          <ChartBuilder rows={allRows} columns={file.columns} analytics={analytics} />
        ))}

      {tab === 'insights' && <InsightsPanel analytics={analytics} insights={insights} />}

      {tab === 'report' && <ReportView file={file} insights={insights} />}

      {tab === 'export' &&
        (rowsLoading || !allRows ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ExportPanel file={file} rows={allRows} analytics={analytics} insights={insights} />
        ))}
    </div>
  );
}
