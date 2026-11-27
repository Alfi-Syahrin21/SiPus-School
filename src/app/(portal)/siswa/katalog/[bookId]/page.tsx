import { notFound } from 'next/navigation';
import { ReservationStatus, Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { expireStaleReservations } from '@/lib/reservations';
import { getLibraryConfig } from '@/lib/system-config';
import { StudentBookDetail } from '@/components/student-book-detail';

export default async function SiswaBookDetailPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const user = await requireRole([Role.SISWA]);
  await expireStaleReservations();
  const { bookId } = await params;
  const now = new Date();

  const [book, config, blockingLoan, ownReservation, ownLoan, activeBookingCount] = await Promise.all([
    prisma.book.findUnique({
      where: { id: bookId },
      include: {
        copies: {
          orderBy: { copyCode: 'asc' },
        },
      },
    }),
    getLibraryConfig(),
    prisma.loanItem.findFirst({
      where: {
        loan: { studentId: user.id },
        OR: [
          { returnedAt: null, dueDate: { lt: now } },
          { returnedAt: { not: null }, fineAmount: { gt: 0 }, isFinePaid: false },
          { isLostUnresolved: true },
        ],
      },
      select: { id: true },
    }),
    prisma.reservation.findFirst({
      where: {
        studentId: user.id,
        bookId,
        status: ReservationStatus.ACTIVE,
      },
      select: { id: true },
    }),
    prisma.loanItem.findFirst({
      where: {
        returnedAt: null,
        loan: { studentId: user.id },
        copy: { bookId },
      },
      select: { id: true },
    }),
    prisma.reservation.count({
      where: {
        studentId: user.id,
        status: ReservationStatus.ACTIVE,
      },
    }),
  ]);

  if (!book) {
    notFound();
  }

  return (
    <StudentBookDetail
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
      hasBlockingPenalty={Boolean(blockingLoan)}
      isAlreadyBooked={Boolean(ownReservation)}
      isCurrentlyBorrowed={Boolean(ownLoan)}
      bookingExpiryHours={config.bookingExpiryHours}
      activeBookingCount={activeBookingCount}
      maxActiveBookings={config.maxActiveBookings}
    />
  );
}

