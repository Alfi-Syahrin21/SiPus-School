import { notFound } from 'next/navigation';
import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { BookCopiesManager } from '@/components/book-copies-manager';

export default async function PetugasBookDetailPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  const { bookId } = await params;

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: {
      copies: {
        orderBy: { copyCode: 'asc' },
      },
    },
  });

  if (!book) {
    notFound();
  }

  return (
    <BookCopiesManager
      book={{
        id: book.id,
        isbn: book.isbn,
        title: book.title,
        author: book.author,
        publisher: book.publisher,
        publishYear: book.publishYear,
        category: book.category,
        description: book.description,
        shelfLocation: book.shelfLocation,
        coverUrl: book.coverUrl,
        isTextbook: book.isTextbook,
      }}
      copies={book.copies.map((c) => ({
        id: c.id,
        copyCode: c.copyCode,
        customLocation: c.customLocation,
        condition: c.condition,
        status: c.status,
      }))}
    />
  );
}

