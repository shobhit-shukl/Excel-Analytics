import { useState } from 'react';
import { FileDown, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { exportCSV, exportExcel, exportPDFReport } from '@/lib/exportUtils';

/**
 * Export tab: PDF report, Excel workbook, CSV.
 * (PNG chart export lives on the chart builder itself.)
 */
export default function ExportPanel({ file, rows, analytics, insights }) {
  const [busy, setBusy] = useState('');

  const run = async (kind, fn) => {
    setBusy(kind);
    try {
      // Give the spinner a frame to paint before the sync export work
      await new Promise((r) => setTimeout(r, 50));
      fn();
      toast.success(`${kind.toUpperCase()} export ready`);
    } catch (err) {
      toast.error(`Export failed: ${err.message}`);
    } finally {
      setBusy('');
    }
  };

  const options = [
    {
      kind: 'pdf',
      icon: FileText,
      title: 'PDF Report',
      description: 'Full written report: scores, findings, risks, recommendations and statistics tables.',
      action: () => exportPDFReport({ fileName: file.displayName, insights, analytics }),
    },
    {
      kind: 'excel',
      icon: FileSpreadsheet,
      title: 'Excel Report',
      description: 'The parsed dataset as an .xlsx workbook.',
      action: () => exportExcel(rows, file.displayName),
    },
    {
      kind: 'csv',
      icon: FileDown,
      title: 'CSV',
      description: 'Raw comma-separated values for any tool.',
      action: () => exportCSV(rows, file.displayName),
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {options.map(({ kind, icon: Icon, title, description, action }) => (
        <Card key={kind} className="animate-fade-in-up">
          <CardHeader>
            <div className="mb-1 w-fit rounded-lg bg-accent p-2.5 text-accent-foreground">
              <Icon className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline" disabled={Boolean(busy)} onClick={() => run(kind, action)}>
              {busy === kind ? <Loader2 className="animate-spin" /> : <FileDown />}
              Download
            </Button>
          </CardContent>
        </Card>
      ))}
      <p className="text-xs text-muted-foreground md:col-span-3">
        Tip: charts can be downloaded as PNG from the Visualize tab.
      </p>
    </div>
  );
}
