import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/useDebounce';
import { getFileData } from '@/services/fileService';
import { apiError } from '@/services/api';
import { toast } from 'sonner';

/**
 * Server-driven data grid: pagination, full-text search, column sorting
 * and per-column value filter — all delegated to the /files/:id/data API.
 */
export default function DataTable({ fileId, columns }) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [filterColumn, setFilterColumn] = useState('');
  const [filterValue, setFilterValue] = useState('');

  const debouncedSearch = useDebounce(search);
  const debouncedFilter = useDebounce(filterValue);

  // Reset to first page whenever a query input changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, sortBy, sortDir, filterColumn, debouncedFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getFileData(fileId, {
      page,
      limit: 25,
      search: debouncedSearch || undefined,
      sortBy: sortBy || undefined,
      sortDir,
      filterColumn: filterColumn || undefined,
      filterValue: debouncedFilter || undefined,
    })
      .then((data) => {
        if (cancelled) return;
        setRows(data.rows);
        setPagination(data.pagination);
      })
      .catch((err) => toast.error(apiError(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [fileId, page, debouncedSearch, sortBy, sortDir, filterColumn, debouncedFilter]);

  const toggleSort = (col) => {
    if (sortBy !== col) {
      setSortBy(col);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortBy('');
    }
  };

  const colNames = columns.map((c) => c.name);

  return (
    <div className="space-y-3">
      {/* Toolbar: search + column filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all columns…"
            className="w-64 pl-8"
          />
        </div>
        <Select value={filterColumn} onChange={(e) => setFilterColumn(e.target.value)} className="w-44">
          <option value="">Filter column…</option>
          {colNames.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        {filterColumn && (
          <Input
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            placeholder={`Exact value in ${filterColumn}`}
            className="w-48"
          />
        )}
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">
          {pagination.total.toLocaleString()} rows
        </span>
      </div>

      {/* Grid */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {colNames.map((c) => (
                <TableHead key={c}>
                  <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort(c)}>
                    {c}
                    {sortBy === c ? (
                      sortDir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-40" />
                    )}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  {colNames.map((c) => (
                    <TableCell key={c}><Skeleton className="h-4 w-full max-w-28" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length ? (
              rows.map((row, i) => (
                <TableRow key={i}>
                  {colNames.map((c) => (
                    <TableCell key={c} className="max-w-56 truncate tabular-nums" title={row[c] === null ? '' : String(row[c])}>
                      {row[c] === null || row[c] === undefined ? <span className="text-muted-foreground/50">—</span> : String(row[c])}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={colNames.length} className="py-10 text-center text-muted-foreground">
                  No rows match the current filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {pagination.page} of {pagination.totalPages}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft /> Prev
          </Button>
          <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
