import Link from 'next/link';
import { Role } from '@prisma/client';
import { BookCopy, BookOpen, ClipboardList, Users, ArrowRight } from 'lucide-react';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default async function AdminDashboardPage() {
  await requireRole([Role.ADMIN]);

  const [totalUsers, totalBooks, totalCopies, activeLoans, recentLogs] = await Promise.all([
    prisma.user.count(),
    prisma.book.count(),
    prisma.bookCopy.count(),
    prisma.loanItem.count({ where: { returnedAt: null } }),
    prisma.auditLog.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { fullName: true, username: true, role: true } } },
    }),
  ]);

  const stats = [
    { label: 'Total Akun Terdaftar', value: totalUsers, icon: Users, href: '/admin/users' },
    { label: 'Master Judul Buku', value: totalBooks, icon: BookOpen, href: '/petugas/katalog' },
    { label: 'Total Eksemplar Fisik', value: totalCopies, icon: BookCopy, href: '/petugas/katalog' },
    { label: 'Buku Sedang Dipinjam', value: activeLoans, icon: ClipboardList, href: '/petugas/sirkulasi' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Admin</h1>
        <p className="text-sm text-slate-500">
          Ringkasan tata kelola sistem, pengguna, inventaris, dan log aktivitas terbaru.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href}>
              <Card className="transition-colors hover:border-indigo-300">
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Aktivitas Terbaru (Audit Log)</CardTitle>
            <CardDescription>Rekaman aktivitas autentikasi dan transaksi sistem.</CardDescription>
          </div>
          <Link
            href="/admin/audit-logs"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
          >
            Lihat semua <ArrowRight className="h-3.5 w-3.5" />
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
                      <span className="font-mono text-xs text-slate-500">({log.actor.username})</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {log.action} • {log.entityType}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="secondary">{log.actor.role}</Badge>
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

