import { Role } from '@prisma/client';
import { MapPin } from 'lucide-react';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export default async function SiswaKatalogPage() {
  await requireRole([Role.SISWA]);

  const books = await prisma.book.findMany({
    orderBy: { title: 'asc' },
    include: {
      copies: {
        select: { id: true, status: true, condition: true, customLocation: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Katalog Buku</h1>
        <p className="text-sm text-slate-500">
          Jelajahi koleksi buku Perpustakaan Sekolah, cek lokasi rak, dan ketersediaan stok.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {books.map((book) => {
          const availableCount = book.copies.filter(
            (c) => c.status === 'AVAILABLE' && c.condition !== 'HILANG'
          ).length;

          return (
            <Card key={book.id} className="flex flex-col overflow-hidden">
              <div className="relative aspect-[3/4] w-full overflow-hidden border-b border-slate-200 bg-slate-200">
                <BookCover coverUrl={book.coverUrl} title={book.title} />
                <div className="absolute right-2 top-2">
                  <Badge variant={availableCount > 0 ? 'success' : 'secondary'}>
                    {availableCount > 0 ? `Tersedia: ${availableCount}` : 'Stok Habis'}
                  </Badge>
                </div>
              </div>
              <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{book.category}</Badge>
                    {book.isTextbook && <Badge variant="info">Buku Paket</Badge>}
                  </div>
                  <h2 className="line-clamp-2 text-sm font-semibold text-slate-900 sm:text-base">
                    {book.title}
                  </h2>
                  <p className="text-xs text-slate-500">{book.author}</p>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{book.shelfLocation}</span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    Total {book.copies.length} eksemplar
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
