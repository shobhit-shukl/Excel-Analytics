import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileSpreadsheet, Pencil, Star, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useFetch } from '@/hooks/useFetch';
import { deleteFile, listFiles, renameFile, toggleFavorite } from '@/services/fileService';
import { apiError } from '@/services/api';
import { formatBytes, formatDate, formatNumber } from '@/lib/utils';

export default function FilesPage() {
  const { data: files, loading, setData } = useFetch(listFiles, []);
  const [renaming, setRenaming] = useState(null); // file being renamed
  const [newName, setNewName] = useState('');
  const [deleting, setDeleting] = useState(null); // file pending delete confirm

  const patchFile = (updated) => setData((prev) => prev.map((f) => (f.id === updated.id ? { ...f, ...updated } : f)));

  const handleFavorite = async (file) => {
    try {
      const updated = await toggleFavorite(file.id, !file.favorite);
      patchFile(updated);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const handleRename = async () => {
    try {
      const updated = await renameFile(renaming.id, newName);
      patchFile(updated);
      toast.success('File renamed');
      setRenaming(null);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteFile(deleting.id);
      setData((prev) => prev.filter((f) => f.id !== deleting.id));
      toast.success('File deleted');
      setDeleting(null);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const sorted = files ? [...files].sort((a, b) => Number(b.favorite) - Number(a.favorite)) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Files</h1>
          <p className="text-sm text-muted-foreground">Upload history — favorites are pinned to the top.</p>
        </div>
        <Link to="/upload">
          <Button>
            <Upload /> Upload
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      ) : sorted.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((file, i) => (
            <Card key={file.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 40}ms` }}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/files/${file.id}`} className="flex min-w-0 items-start gap-3">
                    <FileSpreadsheet className="mt-0.5 h-8 w-8 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold hover:underline" title={file.displayName}>
                        {file.displayName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatNumber(file.rowCount)} rows · {file.columnCount} cols · {formatBytes(file.sizeBytes)}
                      </p>
                    </div>
                  </Link>
                  <button
                    onClick={() => handleFavorite(file)}
                    aria-label={file.favorite ? 'Unfavorite' : 'Favorite'}
                    className="text-muted-foreground transition-colors hover:text-amber-500"
                  >
                    <Star className={file.favorite ? 'h-5 w-5 fill-amber-400 text-amber-400' : 'h-5 w-5'} />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="uppercase">{file.fileType}</Badge>
                    <span className="text-xs text-muted-foreground">{formatDate(file.createdAt)}</span>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Rename"
                      onClick={() => {
                        setRenaming(file);
                        setNewName(file.displayName);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete"
                      className="hover:text-destructive"
                      onClick={() => setDeleting(file)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <FileSpreadsheet className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-medium">No files uploaded yet</p>
            <p className="text-sm text-muted-foreground">Upload a spreadsheet to see it here.</p>
          </CardContent>
        </Card>
      )}

      {/* Rename dialog */}
      <Dialog open={Boolean(renaming)} onClose={() => setRenaming(null)} title="Rename file">
        <div className="space-y-4">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={120} autoFocus />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRenaming(null)}>Cancel</Button>
            <Button onClick={handleRename} disabled={!newName.trim()}>Save</Button>
          </div>
        </div>
      </Dialog>

      {/* Delete confirm dialog */}
      <Dialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete file?"
        description={`"${deleting?.displayName}" and its analysis will be permanently removed, including the stored file on Cloudinary.`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete}>Delete</Button>
        </div>
      </Dialog>
    </div>
  );
}
