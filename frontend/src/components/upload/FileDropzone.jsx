import { useRef, useState } from 'react';
import { FileSpreadsheet, UploadCloud } from 'lucide-react';
import { cn, formatBytes } from '@/lib/utils';

const ACCEPT = '.xlsx,.xls,.csv';
const MAX_MB = 10;

/**
 * Drag-and-drop + click file picker for spreadsheets.
 * Validates extension and size before handing the file up.
 */
export default function FileDropzone({ onFileSelected, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const pick = (file) => {
    setError('');
    if (!file) return;
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.xlsx', '.xls', '.csv'].includes(ext)) {
      setError('Only .xlsx, .xls and .csv files are supported');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`File is too large (${formatBytes(file.size)}). Max is ${MAX_MB}MB.`);
      return;
    }
    onFileSelected(file);
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a spreadsheet"
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && !disabled && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) pick(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-10 text-center transition-colors',
          dragging ? 'border-primary bg-accent' : 'border-border hover:border-primary/50 hover:bg-muted/40',
          disabled && 'pointer-events-none opacity-60'
        )}
      >
        <div className="rounded-full bg-accent p-3 text-accent-foreground">
          {dragging ? <FileSpreadsheet className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
        </div>
        <div>
          <p className="font-medium">Drop your spreadsheet here, or click to browse</p>
          <p className="mt-1 text-sm text-muted-foreground">.xlsx, .xls or .csv — up to {MAX_MB}MB</p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = ''; // allow re-selecting the same file
        }}
      />

      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
