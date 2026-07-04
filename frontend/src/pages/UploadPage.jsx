import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import FileDropzone from '@/components/upload/FileDropzone';
import { uploadFile } from '@/services/fileService';
import { apiError } from '@/services/api';
import { formatBytes } from '@/lib/utils';

export default function UploadPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState('idle'); // idle | uploading | analyzing | done

  const handleFile = async (selected) => {
    setFile(selected);
    setPhase('uploading');
    setProgress(0);
    try {
      const result = await uploadFile(selected, (pct) => {
        setProgress(pct);
        if (pct >= 100) setPhase('analyzing'); // server is parsing + analyzing
      });
      setPhase('done');
      toast.success(result.message || 'File uploaded and analyzed');
      navigate(`/files/${result.file.id}`);
    } catch (err) {
      setPhase('idle');
      setFile(null);
      toast.error(apiError(err));
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Upload spreadsheet</h1>
        <p className="text-sm text-muted-foreground">
          Your file is stored securely on Cloudinary and analyzed automatically after upload.
        </p>
      </div>

      <Card className="animate-fade-in-up">
        <CardHeader>
          <CardTitle>New dataset</CardTitle>
          <CardDescription>Excel (.xlsx, .xls) or CSV files are parsed on the first sheet</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FileDropzone onFileSelected={handleFile} disabled={phase === 'uploading' || phase === 'analyzing'} />

          {file && phase !== 'idle' && (
            <div className="rounded-lg border p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="truncate font-medium">{file.name}</span>
                <span className="ml-2 shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
              </div>
              <Progress value={phase === 'uploading' ? progress : 100} className="mt-3" />
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                {phase === 'uploading' && <>Uploading… {progress}%</>}
                {phase === 'analyzing' && (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Parsing data and generating insights…
                  </>
                )}
                {phase === 'done' && (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Done — redirecting…
                  </>
                )}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What happens after upload?</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
          <div>
            <p className="font-medium text-foreground">1 · Parse</p>
            Columns and types are detected automatically, including dates and numbers.
          </div>
          <div>
            <p className="font-medium text-foreground">2 · Analyze</p>
            Statistics, trends, outliers, duplicates and correlations are computed.
          </div>
          <div>
            <p className="font-medium text-foreground">3 · Report</p>
            Insights, scores and a full report are generated instantly.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
