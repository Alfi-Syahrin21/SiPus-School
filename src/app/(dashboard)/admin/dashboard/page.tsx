import Link from 'next/link';
import { Role } from '@prisma/client';
import { ArrowRight, BarChart3, BookCopy, BookOpen, ClipboardList, Users } from 'lucide-react';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function toWibDateKey(date: Date): string {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  return wib.toISOString().slice(0, 10);
}

export default async function AdminDashboardPage() {
  await requireRole([Role.ADMIN]);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalBooks,
    totalCopies,
    activeLoans,
    overdueLoans,
    activeStudents,
    activeStaff,
    paidFinesThisMonth,
    recentLogs,
    recentBorrowed,
    recentReturned,
  ] = await Promise.all([
    prisma.book.count(),
    prisma.bookCopy.count(),
    prisma.loanItem.count({ where: { returnedAt: null } }),
    prisma.loanItem.count({ where: { returnedAt: null, dueDate: { lt: now } } }),
    prisma.user.count({ where: { role: 'SISWA', isActive: true } }),
    prisma.user.count({ where: { role: 'PETUGAS', isActive: true } }),
    prisma.loanItem.aggregate({
      where: { isFinePaid: true, returnedAt: { gte: startOfMonth } },
      _sum: { fineAmount: true },
    }),
    prisma.auditLog.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { fullName: true, username: true, role: true } } },
    }),
    prisma.loanItem.findMany({
      where: { borrowedAt: { gte: sevenDaysAgo } },
      select: { borrowedAt: true },
    }),
    prisma.loanItem.findMany({
      where: { returnedAt: { gte: sevenDaysAgo } },
      select: { returnedAt: true },
    }),
  ]);

  const finesTotal = paidFinesThisMonth._sum.fineAmount ?? 0;

  // Hitung agregasi 7 hari terakhir (WIB)
  const dayBuckets: { key: string; label: string; borrowed: number; returned: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = toWibDateKey(d);
    const label = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
    }).format(d);
    dayBuckets.push({ key, label, borrowed: 0, returned: 0 });
  }

  const bucketMap = new Map(dayBuckets.map((b) => [b.key, b]));
  for (const row of recentBorrowed) {
    const b = bucketMap.get(toWibDateKey(row.borrowedAt));
    if (b) b.borrowed += 1;
  }
  for (const row of recentReturned) {
    if (row.returnedAt) {
      const b = bucketMap.get(toWibDateKey(row.returnedAt));
      if (b) b.returned += 1;
    }
  }

  const maxDailyCount = Math.max(
    1,
    ...dayBuckets.map((b) => Math.max(b.borrowed, b.returned))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Admin</h1>
        <p className="text-sm text-slate-500">
          Ringkasan tata kelola sistem, pengguna aktif, tren sirkulasi 7 hari, dan log aktivitas.
        </p>
      </div>

      {/* Baris 1: 4 Kartu Statistik KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/petugas/katalog">
          <Card className="transition-colors hover:border-blue-300">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Total Judul &amp; Eksemplar</p>
                <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {totalBooks} / {totalCopies}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">Judul / Eksemplar fisik</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <BookOpen className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/petugas/sirkulasi">
          <Card className="transition-colors hover:border-blue-300">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Sedang Dipinjam</p>
                <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {activeLoans} Eks.
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-rose-600">
                  {overdueLoans} Terlambat
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                <BookCopy className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/users">
          <Card className="transition-colors hover:border-blue-300">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Pengguna Aktif</p>
                <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {activeStudents} Siswa
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{activeStaff} Petugas</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <Users className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/settings">
          <Card className="transition-colors hover:border-blue-300">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Denda Terkumpul Bulan Ini</p>
                <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {formatCurrency(finesTotal)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">Pembayaran tunai lunas</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <ClipboardList className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Baris 2: Grafik Sirkulasi 7 Hari (65%) + Log Aktivitas Terbaru (35%) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-700" />
                Grafik Sirkulasi 7 Hari Terakhir
              </CardTitle>
              <CardDescription>Perbandingan peminjaman vs pengembalian harian.</CardDescription>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-700" />
                Pinjam
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Kembali
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 items-end gap-2 pt-4" style={{ minHeight: '210px' }}>
              {dayBuckets.map((day) => {
                const borrowHeight = Math.round((day.borrowed / maxDailyCount) * 140);
                const returnHeight = Math.round((day.returned / maxDailyCount) * 140);
                return (
                  <div key={day.key} className="flex flex-col items-center gap-2">
                    <div className="flex h-40 items-end gap-1">
                      <div className="flex flex-col items-center gap-1">
                        <span className="font-mono text-[10px] text-slate-500">
                          {day.borrowed}
                        </span>
                        <div
                          className="w-3.5 rounded-t bg-blue-700 transition-all sm:w-4"
                          style={{ height: `${Math.max(4, borrowHeight)}px` }}
                          title={`Pinjam: ${day.borrowed}`}
                        />
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <span className="font-mono text-[10px] text-slate-500">
                          {day.returned}
                        </span>
                        <div
                          className="w-3.5 rounded-t bg-emerald-500 transition-all sm:w-4"
                          style={{ height: `${Math.max(4, returnHeight)}px` }}
                          title={`Kembali: ${day.returned}`}
                        />
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Log Aktivitas Terbaru</CardTitle>
              <CardDescription>5 aktivitas sistem terakhir.</CardDescription>
            </div>
            <Link
              href="/admin/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              Lihat Semua <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentLogs.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada aktivitas tercatat.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {log.actor.fullName}{' '}
                        <span className="font-mono text-xs text-slate-500">
                          ({log.actor.username})
                        </span>
                      </p>
                      <p className="truncate font-mono text-xs text-slate-500">
                        {log.action} • {log.entityType}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5">
                      <Badge variant={log.actor.role === 'ADMIN' ? 'warning' : 'default'}>
                        {log.actor.role}
                      </Badge>
                      <span className="text-[10px] text-slate-400">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
