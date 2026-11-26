'use client';

import { useMemo, useState } from 'react';
import { ClipboardList, FileJson, Filter, RotateCcw } from 'lucide-react';
import { Role } from '@prisma/client';
import { formatDateTime } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export interface AuditLogRow {
  id: string;
  actorId: string;
  actorName: string;
  actorUsername: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string | null;
  details: unknown;
  createdAt: string;
}

export function AuditLogsViewer({ logs }: { logs: AuditLogRow[] }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [actorFilter, setActorFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);

  const actorOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of logs) {
      map.set(l.actorId, `${l.actorName} (${l.actorUsername})`);
    }
    return Array.from(map.entries());
  }, [logs]);

  const actionOptions = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.action))).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const startMs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
    const endMs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null;

    return logs.filter((l) => {
      if (actorFilter !== 'ALL' && l.actorId !== actorFilter) return false;
      if (actionFilter !== 'ALL' && l.action !== actionFilter) return false;
      const createdMs = new Date(l.createdAt).getTime();
      if (startMs !== null && createdMs < startMs) return false;
      if (endMs !== null && createdMs > endMs) return false;
      return true;
    });
  }, [logs, startDate, endDate, actorFilter, actionFilter]);

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
    setActorFilter('ALL');
    setActionFilter('ALL');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Audit Log Sistem</h1>
        <p className="text-sm text-slate-500">
          Pemantauan kronologis aktivitas autentikasi, sirkulasi, perubahan data, dan konfigurasi.
        </p>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-5">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Dari Tanggal</label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Sampai Tanggal</label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Aktor</label>
            <Select value={actorFilter} onChange={(e) => setActorFilter(e.target.value)}>
              <option value="ALL">Semua Aktor</option>
              {actorOptions.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Jenis Aksi</label>
            <Select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
              <option value="ALL">Semua Aksi</option>
              {actionOptions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-end">
            <Button variant="outline" onClick={resetFilters} className="w-full">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabel Kronologis */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            Menampilkan <strong className="font-mono">{filteredLogs.length}</strong> log terbaru
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Waktu (WIB)</th>
                <th className="px-4 py-3">Aktor &amp; Role</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Target Entitas</th>
                <th className="px-4 py-3 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    <ClipboardList className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    Tidak ada log aktivitas yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-slate-900">{log.actorName}</span>
                        <Badge
                          variant={
                            log.actorRole === 'ADMIN'
                              ? 'warning'
                              : log.actorRole === 'PETUGAS'
                                ? 'default'
                                : 'secondary'
                          }
                        >
                          {log.actorRole}
                        </Badge>
                      </div>
                      <p className="font-mono text-[11px] text-slate-500">{log.actorUsername}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="info" className="font-mono text-[11px]">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {log.entityType}
                      {log.entityId ? ` • ${log.entityId.slice(0, 8)}...` : ''}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedLog(log)}
                      >
                        <FileJson className="h-3.5 w-3.5" />
                        Detail JSON
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Inspeksi JSON */}
      <Dialog
        open={Boolean(selectedLog)}
        onOpenChange={(open) => !open && setSelectedLog(null)}
        title="Detail Payload Audit Log"
        description={
          selectedLog
            ? `${selectedLog.action} oleh ${selectedLog.actorName} • ${formatDateTime(selectedLog.createdAt)}`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedLog && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div>
                <span className="text-slate-500">Entity Type:</span>{' '}
                <strong className="font-mono">{selectedLog.entityType}</strong>
              </div>
              <div>
                <span className="text-slate-500">Entity ID:</span>{' '}
                <strong className="font-mono">{selectedLog.entityId || '-'}</strong>
              </div>
            </div>

            <pre className="max-h-80 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-300">
              {JSON.stringify(selectedLog.details ?? {}, null, 2)}
            </pre>

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelectedLog(null)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

