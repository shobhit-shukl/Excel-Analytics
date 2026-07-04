import { useState } from 'react';
import { BarChart3, Database, FileSpreadsheet, HardDrive, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StatCard, { StatCardSkeleton } from '@/components/dashboard/StatCard';
import BarChartView from '@/components/charts/BarChartView';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/hooks/useAuth';
import { deleteAnyFile, deleteUser, getPlatformAnalytics, listAllFiles, listUsers } from '@/services/adminService';
import { apiError } from '@/services/api';
import { formatBytes, formatDate, formatNumber } from '@/lib/utils';

const TABS = [
  { value: 'users', label: 'Users', icon: Users },
  { value: 'files', label: 'Files', icon: FileSpreadsheet },
  { value: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export default function AdminPage() {
  const { user: me } = useAuth();
  const [tab, setTab] = useState('users');
  const [confirm, setConfirm] = useState(null); // { type: 'user'|'file', item }

  const users = useFetch(listUsers, []);
  const files = useFetch(listAllFiles, []);
  const analytics = useFetch(getPlatformAnalytics, []);

  const handleConfirm = async () => {
    try {
      if (confirm.type === 'user') {
        await deleteUser(confirm.item.id);
        users.setData((prev) => prev.filter((u) => u.id !== confirm.item.id));
        files.refetch();
        toast.success('User deleted');
      } else {
        await deleteAnyFile(confirm.item.id);
        files.setData((prev) => prev.filter((f) => f.id !== confirm.item.id));
        toast.success('File deleted');
      }
      analytics.refetch();
      setConfirm(null);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const a = analytics.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-sm text-muted-foreground">Manage users, files and platform usage.</p>
      </div>

      {/* Platform stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {analytics.loading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard icon={Users} label="Total Users" value={formatNumber(a?.totalUsers)} index={0} />
            <StatCard icon={FileSpreadsheet} label="Total Files" value={formatNumber(a?.totalFiles)} index={1} />
            <StatCard icon={HardDrive} label="Storage Used" value={formatBytes(a?.storageBytes)} index={2} />
            <StatCard icon={Database} label="Total Rows" value={formatNumber(a?.totalRows)} index={3} />
          </>
        )}
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'users' && (
        <Card>
          <CardHeader>
            <CardTitle>All users</CardTitle>
            <CardDescription>Deleting a user also removes all their uploaded files</CardDescription>
          </CardHeader>
          <CardContent>
            {users.loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Files</TableHead>
                    <TableHead>Storage</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.data?.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Badge variant={u.role === 'admin' ? 'default' : 'secondary'}>{u.role}</Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">{u.files}</TableCell>
                      <TableCell className="tabular-nums">{formatBytes(u.storageBytes)}</TableCell>
                      <TableCell>{formatDate(u.createdAt)}</TableCell>
                      <TableCell>
                        {u.id !== me?.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:text-destructive"
                            aria-label={`Delete ${u.name}`}
                            onClick={() => setConfirm({ type: 'user', item: u })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'files' && (
        <Card>
          <CardHeader>
            <CardTitle>All uploaded files</CardTitle>
          </CardHeader>
          <CardContent>
            {files.loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Rows</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {files.data?.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell className="max-w-52 truncate font-medium">{f.displayName}</TableCell>
                      <TableCell>
                        <span>{f.owner?.name || '—'}</span>
                        <span className="block text-xs text-muted-foreground">{f.owner?.email}</span>
                      </TableCell>
                      <TableCell><Badge variant="secondary" className="uppercase">{f.fileType}</Badge></TableCell>
                      <TableCell className="tabular-nums">{formatNumber(f.rowCount)}</TableCell>
                      <TableCell className="tabular-nums">{formatBytes(f.sizeBytes)}</TableCell>
                      <TableCell>{formatDate(f.createdAt)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="hover:text-destructive"
                          aria-label={`Delete ${f.displayName}`}
                          onClick={() => setConfirm({ type: 'file', item: f })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'analytics' && (
        <Card>
          <CardHeader>
            <CardTitle>Uploads per day</CardTitle>
            <CardDescription>Last 30 days of upload activity</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.loading ? (
              <Skeleton className="h-72 w-full" />
            ) : a?.uploadsByDay?.length ? (
              <BarChartView data={a.uploadsByDay.map((d) => ({ name: d.date, value: d.count }))} yLabel="Uploads" />
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">No uploads yet.</p>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.type === 'user' ? 'Delete user?' : 'Delete file?'}
        description={
          confirm?.type === 'user'
            ? `"${confirm?.item?.name}" and all of their uploaded files will be permanently removed.`
            : `"${confirm?.item?.displayName}" will be permanently removed.`
        }
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleConfirm}>Delete</Button>
        </div>
      </Dialog>
    </div>
  );
}
