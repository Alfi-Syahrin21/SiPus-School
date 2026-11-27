'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookmarkPlus,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { createReservationAction } from '@/actions/portal';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 12;

export interface StudentCatalogBook {
  id: string;
  isbn: string | null;
  title: string;
  author: string;
  category: string;
  shelfLocation: string;
  coverUrl: string | null;
  isTextbook: boolean;
  totalCopies: number;
  availableCopies: number;
  hasCustomShelfCopies: boolean;
}

interface StudentCatalogProps {
  books: StudentCatalogBook[];
  hasBlockingPenalty: boolean;
  alreadyBookedBookIds: string[];
  currentlyBorrowedBookIds: string[];
  bookingExpiryHours: number;
  activeBookingCount: number;
  maxActiveBookings: number;
}

export function StudentCatalog({
  books,
  hasBlockingPenalty,
  alreadyBookedBookIds,
  currentlyBorrowedBookIds,
  bookingExpiryHours,
  activeBookingCount,
  maxActiveBookings,
}: StudentCatalogProps) {
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [bookingTarget, setBookingTarget] = useState<StudentCatalogBook | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(books.map((b) => b.category))).sort();
    return ['Semua', ...unique];
  }, [books]);

  const isBookingQuotaFull = activeBookingCount >= maxActiveBookings;

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((b) => {
      if (selectedCategory !== 'Semua' && b.category !== selectedCategory) return false;
      if (onlyAvailable && b.availableCopies <= 0) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.isbn?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [books, searchQuery, selectedCategory, onlyAvailable]);

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBooks = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredBooks.slice(start, start + PAGE_SIZE);
  }, [filteredBooks, safePage]);

  const handleConfirmBooking = () => {
    if (!bookingTarget) return;
    startTransition(async () => {
      const res = await createReservationAction(bookingTarget.id);
      if (res.ok) {
        toast.success(res.message);
        setBookingTarget(null);
      } else {
        toast.error(res.error ?? 'Gagal melakukan booking.');
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Katalog Buku</h1>
          <p className="text-sm text-slate-500">
            Cari koleksi buku Perpustakaan Sekolah, cek lokasi rak, atau booking buku reguler.
          </p>
        </div>
        <Badge
          variant={isBookingQuotaFull ? 'warning' : 'secondary'}
          className="self-start font-mono"
        >
          Kuota Booking: {activeBookingCount} / {maxActiveBookings}
        </Badge>
      </div>

      {hasBlockingPenalty && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">
              Akun Anda memiliki denda belum lunas, buku terlambat, atau tanggungan buku hilang.
            </p>
            <p className="mt-0.5 text-xs text-rose-800">
              Booking dan peminjaman buku reguler sementara dibatasi sampai kewajiban diselesaikan di
              meja petugas (pengecualian tetap berlaku untuk <strong>Buku Paket Belajar</strong>).
            </p>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari judul buku, penulis, atau ISBN..."
              className="pl-9"
            />
          </div>

          <label className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => {
                setOnlyAvailable(e.target.checked);
                setCurrentPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>Tampilkan hanya stok tersedia</span>
          </label>
        </div>

        {/* Chip Kategori Horizontal */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setCurrentPage(1);
              }}
              className={cn(
                'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Katalog (12 Buku per Halaman) */}
      {paginatedBooks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            Tidak ada buku yang sesuai dengan pencarian atau filter Anda.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {paginatedBooks.map((book) => {
              const isBooked = alreadyBookedBookIds.includes(book.id);
              const isBorrowed = currentlyBorrowedBookIds.includes(book.id);
              const canBook =
                !book.isTextbook &&
                book.availableCopies > 0 &&
                !isBooked &&
                !isBorrowed &&
                !hasBlockingPenalty &&
                !isBookingQuotaFull;

              return (
                <Card key={book.id} className="flex flex-col overflow-hidden">
                  <Link
                    href={`/siswa/katalog/${book.id}`}
                    className="relative aspect-[3/4] w-full overflow-hidden border-b border-slate-200 bg-slate-200"
                  >
                    <BookCover coverUrl={book.coverUrl} title={book.title} />
                    <div className="absolute right-2 top-2">
                      <Badge variant={book.availableCopies > 0 ? 'success' : 'secondary'}>
                        {book.availableCopies > 0
                          ? `Tersedia: ${book.availableCopies}`
                          : 'Stok Habis'}
                      </Badge>
                    </div>
                  </Link>

                  <CardContent className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge variant="secondary">{book.category}</Badge>
                        {book.isTextbook && <Badge variant="info">Buku Paket</Badge>}
                      </div>
                      <Link href={`/siswa/katalog/${book.id}`}>
                        <h2 className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-blue-700 sm:text-base">
                          {book.title}
                        </h2>
                      </Link>
                      <p className="truncate text-xs text-slate-500">{book.author}</p>
                    </div>

                    <div className="space-y-3 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">
                          {book.shelfLocation}
                          {book.hasCustomShelfCopies ? ' (+Rak Khusus)' : ''}
                        </span>
                      </div>

                      {book.isTextbook ? (
                        <Link
                          href={`/siswa/katalog/${book.id}`}
                          className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Lihat Detail
                        </Link>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5">
                          <Link
                            href={`/siswa/katalog/${book.id}`}
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Detail
                          </Link>
                          <Button
                            size="sm"
                            disabled={!canBook}
                            onClick={() => setBookingTarget(book)}
                            title={
                              isBooked
                                ? 'Sudah Anda booking'
                                : isBorrowed
                                  ? 'Sedang Anda pinjam'
                                  : hasBlockingPenalty
                                    ? 'Diblokir karena denda/terlambat/buku hilang'
                                    : isBookingQuotaFull
                                      ? `Batas maksimal ${maxActiveBookings} booking aktif tercapai`
                                      : book.availableCopies <= 0
                                        ? 'Stok habis'
                                        : 'Booking buku ini'
                            }
                          >
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            {isBooked ? 'Dibooking' : isBorrowed ? 'Dipinjam' : 'Booking'}
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination Bar */}
          {totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:flex-row">
              <span className="text-slate-500">
                Menampilkan{' '}
                <strong className="font-mono text-slate-800">
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredBooks.length)}
                </strong>{' '}
                dari <strong className="font-mono text-slate-800">{filteredBooks.length}</strong>{' '}
                buku
              </span>

              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </Button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      'h-8 w-8 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer',
                      pageNum === safePage
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    )}
                  >
                    {pageNum}
                  </button>
                ))}

                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Dialog Konfirmasi Booking Cepat */}
      <Dialog
        open={Boolean(bookingTarget)}
        onOpenChange={(open) => !open && setBookingTarget(null)}
        title="Konfirmasi Booking Buku"
        description={`Sistem akan mengunci 1 eksemplar tersedia selama ${bookingExpiryHours} jam.`}
        maxWidthClass="max-w-md"
      >
        {bookingTarget && (
          <div className="space-y-4">
            <div className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="aspect-[3/4] w-16 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-200">
                <BookCover coverUrl={bookingTarget.coverUrl} title={bookingTarget.title} />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="font-semibold text-slate-900">{bookingTarget.title}</p>
                <p className="text-xs text-slate-500">{bookingTarget.author}</p>
                <p className="text-xs text-slate-600">Rak: {bookingTarget.shelfLocation}</p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              Setelah booking berhasil, segera datang ke meja petugas dan tunjukkan{' '}
              <strong>Kartu Digital QR</strong> sebelum batas waktu {bookingExpiryHours} jam habis.
            </p>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setBookingTarget(null)}>
                Batal
              </Button>
              <Button disabled={isPending} onClick={handleConfirmBooking}>
                {isPending ? 'Memproses...' : 'Ya, Booking Sekarang'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
