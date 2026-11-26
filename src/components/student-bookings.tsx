'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { ReservationStatus } from '@prisma/client';
import { CalendarClock, Clock, MapPin, QrCode, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { cancelOwnReservationAction } from '@/actions/portal';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatDateTime } from '@/lib/utils';

export interface StudentBookingRow {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  coverUrl: string | null;
  copyCode: string;
  effectiveLocation: string;
  isTextbook: boolean;
  status: ReservationStatus;
  reservedAt: string;
  expiresAt: string;
}

function CountdownBadge({ expiresAt }: { expiresAt: string }) {
  const [remainingText, setRemainingText] = useState<string>('');

  useEffect(() => {
    const compute = () => {
      const diffMs = new Date(expiresAt).getTime() - Date.now();
      if (diffMs <= 0) {
        setRemainingText('Waktu habis');
        return;
      }
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setRemainingText(`${hours} jam ${minutes} menit lagi`);
    };

    compute();
    const timer = setInterval(compute, 30000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return (
    <Badge variant="warning" className="font-mono">
      <Clock className="mr-1 h-3 w-3" />
      {remainingText || 'Menghitung...'}
    </Badge>
  );
}

export function StudentBookings({ bookings }: { bookings: StudentBookingRow[] }) {
  const [isPending, startTransition] = useTransition();

  const activeBookings = bookings.filter((b) => b.status === 'ACTIVE');
  const pastBookings = bookings.filter((b) => b.status !== 'ACTIVE');

  const handleCancel = (id: string) => {
    startTransition(async () => {
      const res = await cancelOwnReservationAction(id);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.error ?? 'Gagal membatalkan booking.');
      }
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Booking Saya</h1>
        <p className="text-sm text-slate-500">
          Daftar buku yang sedang Anda kunci untuk diambil di meja petugas perpustakaan.
        </p>
      </div>

      {/* Instruksi QR */}
      <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
          <p className="text-xs leading-relaxed">
            <strong>Tunjukkan Kartu Digital QR Anda</strong> kepada petugas perpustakaan sebelum
            batas waktu pengambilan habis agar booking langsung diproses menjadi peminjaman.
          </p>
        </div>
        <Link
          href="/siswa/kartu-digital"
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800"
        >
          <QrCode className="h-3.5 w-3.5" />
          Buka Kartu Digital
        </Link>
      </div>

      {/* Daftar Booking Aktif */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Booking Aktif ({activeBookings.length})
        </h2>

        {activeBookings.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-slate-500">
              <CalendarClock className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              Anda tidak memiliki booking buku aktif saat ini.{' '}
              <Link href="/siswa/katalog" className="font-semibold text-blue-700 hover:underline">
                Cari Buku di Katalog
              </Link>
            </CardContent>
          </Card>
        ) : (
          activeBookings.map((b) => (
            <Card key={b.id} className="overflow-hidden">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <Link
                  href={`/siswa/katalog/${b.bookId}`}
                  className="aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-200"
                >
                  <BookCover coverUrl={b.coverUrl} title={b.bookTitle} />
                </Link>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="warning" className="font-mono">
                      Unit: {b.copyCode}
                    </Badge>
                    <CountdownBadge expiresAt={b.expiresAt} />
                    {b.isTextbook && <Badge variant="info">Buku Paket</Badge>}
                  </div>

                  <div>
                    <Link
                      href={`/siswa/katalog/${b.bookId}`}
                      className="text-base font-bold text-slate-900 hover:text-blue-700 hover:underline"
                    >
                      {b.bookTitle}
                    </Link>
                    <p className="text-xs text-slate-500">{b.author}</p>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      Rak: <strong>{b.effectiveLocation}</strong>
                    </span>
                    <span>
                      Batas Ambil: <strong>{formatDateTime(b.expiresAt)}</strong>
                    </span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleCancel(b.id)}
                  className="shrink-0 border-rose-200 text-rose-700 hover:bg-rose-50"
                >
                  <XCircle className="h-4 w-4" />
                  Batalkan Booking
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Riwayat Booking */}
      {pastBookings.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Riwayat Booking Terakhir
          </h2>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100">
              {pastBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{b.bookTitle}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {b.copyCode} • {formatDateTime(b.reservedAt)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      b.status === 'FULFILLED'
                        ? 'success'
                        : b.status === 'EXPIRED'
                          ? 'danger'
                          : 'secondary'
                    }
                  >
                    {b.status === 'FULFILLED'
                      ? 'Diambil'
                      : b.status === 'EXPIRED'
                        ? 'Kedaluwarsa'
                        : 'Dibatalkan'}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

