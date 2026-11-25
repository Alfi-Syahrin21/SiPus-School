import Link from 'next/link';
import { Role } from '@prisma/client';
import { ArrowRight, BookCopy, BookOpen, ClipboardList, Users } from 'lucide-react';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default async function AdminDashboardPage() {
  await requireRole([Role.ADMIN]);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalBooks,
    totalCopies,
    activeLoans,
    overdueLoans,
    activeStudents,
    activeStaff,
    paidFinesThisMonth,
    recentLogs,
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
  ]);

  const finesTotal = paidFinesThisMonth._sum.fineAmount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Admin</h1>
        <p className="text-sm text-slate-500">
          Ringkasan tata kelola sistem, pengguna aktif, inventaris, dan log aktivitas terbaru.
        </p>
      </div>

      {/* Baris 1: 4 Kartu Statistik KPI sesuai UI/UX Spec */}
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
                <p className="mt-0.5 text-[11px] text-rose-600 font-medium">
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

      {/* Baris 2: Aktivitas Terbaru */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Log Aktivitas Terbaru</CardTitle>
            <CardDescription>5 aktivitas sistem terakhir yang tercatat di Audit Log.</CardDescription>
          </div>
          <Link
            href="/admin/audit-logs"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            Lihat Semua Audit Log <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Belum ada aktivitas tercatat.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">
                      {log.actor.fullName}{' '}
                      <span className="font-mono text-xs text-slate-500">
                        ({log.actor.username})
                      </span>
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {log.action} • {log.entityType}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={log.actor.role === 'ADMIN' ? 'warning' : 'default'}>
                      {log.actor.role}
                    </Badge>
                    <span className="text-xs text-slate-400">{formatDateTime(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
