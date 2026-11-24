import Link from 'next/link';
import { Role } from '@prisma/client';
import { ArrowLeftRight, BookCopy, CalendarClock, SearchCheck } from 'lucide-react';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function PetugasDashboardPage() {
  await requireRole([Role.PETUGAS, Role.ADMIN]);

  const [availableCopies, borrowedCopies, activeReservations, overdueCount] = await Promise.all([
    prisma.bookCopy.count({ where: { status: 'AVAILABLE' } }),
    prisma.bookCopy.count({ where: { status: 'BORROWED' } }),
    prisma.reservation.count({ where: { status: 'ACTIVE' } }),
    prisma.loanItem.count({ where: { returnedAt: null, dueDate: { lt: new Date() } } }),
  ]);

  const quickActions = [
    {
      title: 'POS Sirkulasi Cepat',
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
      desc: 'Kelola master judul buku, generate kode BKA-xxxx, dan cetak label.',
      href: '/petugas/katalog',
      icon: BookCopy,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Petugas</h1>
        <p className="text-sm text-slate-500">
          Ringkasan operasional sirkulasi harian Perpustakaan Sekolah.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Eksemplar Tersedia</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{availableCopies}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Sedang Dipinjam</p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">{borrowedCopies}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Booking Aktif</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{activeReservations}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Pinjaman Terlambat</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">{overdueCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="h-full transition-colors hover:border-indigo-300">
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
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

      <Card>
        <CardContent className="flex items-center gap-3 p-4 text-sm text-slate-600">
          <CalendarClock className="h-5 w-5 shrink-0 text-indigo-600" />
          <span>
            Fase 1 (Autentikasi, Skema Database Prisma v6, &amp; Layout Navigasi) aktif. Modul POS
            Sirkulasi, Katalog &amp; Barcode, serta Pelacakan akan dibangun di fase berikutnya.
          </span>
        </CardContent>
      </Card>
    </div>
  );
}

