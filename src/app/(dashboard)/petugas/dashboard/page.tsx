import Link from 'next/link';
import { Role } from '@prisma/client';
import { AlertTriangle, ArrowLeftRight, BookCopy, Clock, SearchCheck } from 'lucide-react';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { expireStaleReservations } from '@/lib/reservations';
import { calculateFine } from '@/lib/fine-calculator';
import { getLibraryConfig } from '@/lib/system-config';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default async function PetugasDashboardPage() {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  await expireStaleReservations();

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const [todayLoans, todayReturns, activeReservations, dueAndOverdueItems, config] =
    await Promise.all([
      prisma.loanItem.count({ where: { borrowedAt: { gte: startOfDay } } }),
      prisma.loanItem.count({ where: { returnedAt: { gte: startOfDay } } }),
      prisma.reservation.count({ where: { status: 'ACTIVE' } }),
      prisma.loanItem.findMany({
        where: {
          returnedAt: null,
          dueDate: { lte: endOfToday },
        },
        orderBy: { dueDate: 'asc' },
        take: 15,
        include: {
          copy: { include: { book: true } },
          loan: { include: { student: true } },
        },
      }),
      getLibraryConfig(),
    ]);

  const overdueCount = dueAndOverdueItems.filter((i) => i.dueDate < now).length;

  const quickActions = [
    {
      title: 'POS Sirkulasi Kilat',
      desc: 'Proses peminjaman & pengembalian dengan barcode scanner (< 15 detik).',
      href: '/petugas/sirkulasi',
      icon: ArrowLeftRight,
    },
    {
      title: 'Pelacakan Eksemplar',
      desc: 'Lacak peminjam asli buku yang tertukar atau ditemukan (< 5 detik).',
      href: '/petugas/tracing',
      icon: SearchCheck,
    },
    {
      title: 'Katalog & Barcode',
      desc: 'Kelola master judul buku, generate kode BKA-0001, dan cetak label.',
      href: '/petugas/katalog',
      icon: BookCopy,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Operasional</h1>
        <p className="text-sm text-slate-500">
          Ringkasan sirkulasi harian dan akses cepat pelacakan eksemplar Perpustakaan Sekolah.
        </p>
      </div>

      {/* Widget Quick Exemplar Lookup */}
      <Card className="border-slate-300 bg-white">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <SearchCheck className="h-4 w-4 text-blue-700" />
            Pelacakan Kilat Eksemplar (Quick Exemplar Lookup)
          </CardTitle>
          <CardDescription>
            Scan barcode atau ketik kode unit (misal <span className="font-mono">BKA-0001</span>)
            untuk melacak peminjam asli (&lt; 5 detik).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action="/petugas/tracing" method="GET" className="flex flex-col gap-2 sm:flex-row">
            <Input
              name="code"
              scanner
              placeholder="Scan / masukkan kode eksemplar (contoh: BKA-0001)..."
              className="flex-1"
            />
            <Button type="submit" variant="primary" className="shrink-0">
              <SearchCheck className="h-4 w-4" />
              Lacak Sekarang
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Ringkasan Harian */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Peminjaman Hari Ini</p>
            <p className="mt-1 text-2xl font-bold font-mono text-sky-800">{todayLoans}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Pengembalian Hari Ini</p>
            <p className="mt-1 text-2xl font-bold font-mono text-emerald-700">{todayReturns}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Booking Aktif</p>
            <p className="mt-1 text-2xl font-bold font-mono text-amber-700">{activeReservations}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Pinjaman Terlambat</p>
            <p className="mt-1 text-2xl font-bold font-mono text-rose-700">{overdueCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Action Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="h-full transition-colors hover:border-blue-300">
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription>{item.desc}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Tabel Daftar Jatuh Tempo Hari Ini & Terlambat */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-rose-600" />
            Daftar Jatuh Tempo Hari Ini &amp; Terlambat
          </CardTitle>
          <CardDescription>
            Pinjaman yang jatuh tempo hari ini atau sudah melewati batas pengembalian.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Siswa</th>
                <th className="px-4 py-3">Kode &amp; Buku</th>
                <th className="px-4 py-3">Jatuh Tempo</th>
                <th className="px-4 py-3">Status &amp; Estimasi Denda</th>
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {dueAndOverdueItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Tidak ada buku yang jatuh tempo hari ini atau terlambat.
                  </td>
                </tr>
              ) : (
                dueAndOverdueItems.map((item) => {
                  const fine = calculateFine(item.dueDate, now, config);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{item.loan.student.fullName}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {item.loan.student.username}
                          {item.loan.student.className ? ` • ${item.loan.student.className}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-bold text-blue-700">
                          {item.copy.copyCode}
                        </span>
                        <p className="text-xs text-slate-700">{item.copy.book.title}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDate(item.dueDate)}
                      </td>
                      <td className="px-4 py-3">
                        {fine.isOverdue ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="danger">
                              <AlertTriangle className="mr-1 h-3 w-3" />
                              Terlambat {fine.overdueDays}h
                            </Badge>
                            <span className="font-mono text-xs font-semibold text-rose-700">
                              {formatCurrency(fine.fineAmount)}
                            </span>
                          </div>
                        ) : (
                          <Badge variant="warning">Jatuh Tempo Hari Ini</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/petugas/tracing?code=${encodeURIComponent(item.copy.copyCode)}`}
                          className="text-xs font-semibold text-blue-700 hover:underline"
                        >
                          Lihat Detail
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
