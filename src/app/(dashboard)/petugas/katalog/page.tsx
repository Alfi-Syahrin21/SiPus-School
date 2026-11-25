import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { isSupabaseStorageConfigured } from '@/lib/supabase';
import {
  BooksCatalogManager,
  type CatalogBookRow,
} from '@/components/books-catalog-manager';

export default async function PetugasKatalogPage() {
  await requireRole([Role.PETUGAS, Role.ADMIN]);

  const books = await prisma.book.findMany({
    orderBy: { title: 'asc' },
    include: {
      copies: {
        select: { status: true, condition: true },
      },
    },
  });

  const rows: CatalogBookRow[] = books.map((b) => ({
    id: b.id,
    isbn: b.isbn,
    title: b.title,
    author: b.author,
    publisher: b.publisher,
    publishYear: b.publishYear,
    category: b.category,
    description: b.description,
    shelfLocation: b.shelfLocation,
    coverUrl: b.coverUrl,
    isTextbook: b.isTextbook,
    totalCopies: b.copies.length,
    availableCopies: b.copies.filter(
      (c) => c.status === 'AVAILABLE' && c.condition !== 'HILANG'
    ).length,
  }));

  return (
    <BooksCatalogManager
      initialBooks={rows}
      storageConfigured={isSupabaseStorageConfigured()}
    />
  );
}
