import { ReservationStatus, Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { expireStaleReservations } from '@/lib/reservations';
import { getLibraryConfig } from '@/lib/system-config';
import { StudentCatalog, type StudentCatalogBook } from '@/components/student-catalog';

export default async function SiswaKatalogPage() {
  const user = await requireRole([Role.SISWA]);
  await expireStaleReservations();

  const now = new Date();

  const [books, config, blockingLoan, activeReservations, activeLoans] = await Promise.all([
    prisma.book.findMany({
      orderBy: { title: 'asc' },
      include: {
        copies: {
          select: { status: true, condition: true, customLocation: true },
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
    prisma.reservation.findMany({
      where: { studentId: user.id, status: ReservationStatus.ACTIVE },
      select: { bookId: true },
    }),
    prisma.loanItem.findMany({
      where: { returnedAt: null, loan: { studentId: user.id } },
      select: { copy: { select: { bookId: true } } },
    }),
  ]);

  const catalogBooks: StudentCatalogBook[] = books.map((book) => ({
    id: book.id,
    isbn: book.isbn,
    title: book.title,
    author: book.author,
    category: book.category,
    shelfLocation: book.shelfLocation,
    coverUrl: book.coverUrl,
    isTextbook: book.isTextbook,
    totalCopies: book.copies.length,
    availableCopies: book.copies.filter(
      (c) => c.status === 'AVAILABLE' && c.condition !== 'HILANG'
    ).length,
    hasCustomShelfCopies: book.copies.some((c) => Boolean(c.customLocation)),
  }));

  return (
    <StudentCatalog
      books={catalogBooks}
      hasBlockingPenalty={Boolean(blockingLoan)}
      alreadyBookedBookIds={activeReservations.map((r) => r.bookId)}
      currentlyBorrowedBookIds={activeLoans.map((l) => l.copy.bookId)}
      bookingExpiryHours={config.bookingExpiryHours}
      activeBookingCount={activeReservations.length}
      maxActiveBookings={config.maxActiveBookings}
    />
  );
}
