'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { CopyCondition, CopyStatus } from '@prisma/client';
import { AlertTriangle, ArrowLeft, BookmarkPlus, Info, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { createReservationAction } from '@/actions/portal';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface StudentBookDetailProps {
  book: {
    id: string;
    isbn: string | null;
    title: string;
    author: string;
    publisher: string | null;
    publishYear: number | null;
    category: string;
    description: string | null;
    shelfLocation: string;
    coverUrl: string | null;
    isTextbook: boolean;
  };
  copies: {
    id: string;
    copyCode: string;
    customLocation: string | null;
    condition: CopyCondition;
    status: CopyStatus;
  }[];
  hasBlockingPenalty: boolean;
  isAlreadyBooked: boolean;
  isCurrentlyBorrowed: boolean;
  bookingExpiryHours: number;
  activeBookingCount: number;
  maxActiveBookings: number;
}

function statusLabel(status: CopyStatus, condition: CopyCondition) {
  if (condition === 'HILANG') return { text: 'Tidak Tersedia', variant: 'danger' as const };
  switch (status) {
    case 'AVAILABLE':
      return { text: 'Tersedia', variant: 'success' as const };
    case 'BORROWED':
      return { text: 'Dipinjam', variant: 'info' as const };
    case 'RESERVED':
      return { text: 'Di-booking', variant: 'warning' as const };
  }
}

export function StudentBookDetail({
  book,
  copies,
  hasBlockingPenalty,
  isAlreadyBooked,
  isCurrentlyBorrowed,
  bookingExpiryHours,
  activeBookingCount,
  maxActiveBookings,
}: StudentBookDetailProps) {
  const [isPending, startTransition] = useTransition();

  const availableCount = copies.filter(
    (c) => c.status === 'AVAILABLE' && c.condition !== 'HILANG'
  ).length;
  const isBookingQuotaFull = activeBookingCount >= maxActiveBookings;
  const canBook =
    !book.isTextbook &&
    availableCount > 0 &&
    !isAlreadyBooked &&
    !isCurrentlyBorrowed &&
    !hasBlockingPenalty &&
    !isBookingQuotaFull;

  const handleBooking = () => {
    startTransition(async () => {
      const res = await createReservationAction(book.id);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.error ?? 'Gagal melakukan booking.');
      }
    });
  };

  let disabledHint: string | null = null;
  if (!book.isTextbook) {
    if (isAlreadyBooked) {
      disabledHint = 'Anda sudah memiliki booking aktif untuk buku ini. Cek di menu Booking Saya.';
    } else if (isCurrentlyBorrowed) {
      disabledHint = 'Anda sedang meminjam eksemplar dari buku ini.';
    } else if (hasBlockingPenalty) {
      disabledHint =
        'Booking diblokir karena Anda memiliki denda belum lunas, pinjaman terlambat, atau tanggungan buku hilang.';
    } else if (isBookingQuotaFull) {
      disabledHint = `Batas maksimal ${maxActiveBookings} booking aktif bersamaan telah tercapai (${activeBookingCount}/${maxActiveBookings}).`;
    } else if (availableCount === 0) {
      disabledHint = 'Saat ini belum ada unit yang tersedia untuk di-booking.';
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/siswa/katalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Katalog
      </Link>

      {/* 2 Kolom Detail Buku */}
      <Card>
        <CardContent className="grid gap-6 p-6 md:grid-cols-12">
          <div className="space-y-3 md:col-span-4 lg:col-span-3">
            <div className="mx-auto aspect-[3/4] w-48 overflow-hidden rounded-xl border border-slate-200 bg-slate-200 md:w-full">
              <BookCover coverUrl={book.coverUrl} title={book.title} />
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              <span>
                Rak Utama: <strong>{book.shelfLocation}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-5 md:col-span-8 lg:col-span-9">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{book.category}</Badge>
                {book.isTextbook && <Badge variant="info">Buku Paket Belajar</Badge>}
                <Badge variant={availableCount > 0 ? 'success' : 'secondary'}>
                  {availableCount} dari {copies.length} Unit Tersedia
                </Badge>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{book.title}</h1>
              <p className="text-sm font-medium text-slate-600">{book.author}</p>

              <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">Penerbit</span>
                  <p className="font-semibold text-slate-900">{book.publisher || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-500">Tahun Terbit</span>
                  <p className="font-mono font-semibold text-slate-900">
                    {book.publishYear || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">ISBN</span>
                  <p className="font-mono font-semibold text-slate-900">{book.isbn || '-'}</p>
                </div>
              </div>

              <div className="space-y-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Sinopsis / Deskripsi
                </h2>
                <p className="text-sm leading-relaxed text-slate-700">
                  {book.description || 'Belum ada sinopsis untuk buku ini.'}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              {book.isTextbook ? (
                <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                  <span>
                    <strong>Buku Paket Belajar</strong> tidak perlu di-booking dan tidak memiliki
                    batas jatuh tempo/denda. Silakan langsung ambil di meja petugas perpustakaan.
                  </span>
                </div>
              ) : (
                <>
                  {disabledHint && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>{disabledHint}</span>
                    </div>
                  )}

                  <Button
                    size="lg"
                    disabled={!canBook || isPending}
                    onClick={handleBooking}
                    className="w-full sm:w-auto"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    {isPending
                      ? 'Memproses Booking...'
                      : `Booking Buku Ini (Kunci ${bookingExpiryHours} Jam)`}
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabel Ketersediaan Unit */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base">Ketersediaan Unit Eksemplar ({copies.length})</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3">Lokasi Rak</th>
                <th className="px-4 py-3">Kondisi</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {copies.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    Belum ada unit eksemplar terdaftar untuk judul ini.
                  </td>
                </tr>
              ) : (
                copies.map((c, idx) => {
                  const st = statusLabel(c.status, c.condition);
                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-3">
                        <span className="font-medium text-slate-900">Unit #{idx + 1}</span>{' '}
                        <span className="font-mono text-xs text-slate-500">({c.copyCode})</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-slate-700">
                            {c.customLocation || book.shelfLocation}
                          </span>
                          {c.customLocation && <Badge variant="warning">Rak Khusus</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{c.condition}</td>
                      <td className="px-4 py-3">
                        <Badge variant={st.variant}>{st.text}</Badge>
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
