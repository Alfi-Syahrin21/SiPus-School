import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { expireStaleReservations } from '@/lib/reservations';
import { StudentBookings, type StudentBookingRow } from '@/components/student-bookings';

export default async function SiswaBookingPage() {
  const user = await requireRole([Role.SISWA]);
  await expireStaleReservations();

  const reservations = await prisma.reservation.findMany({
    where: { studentId: user.id },
    orderBy: [{ reservedAt: 'desc' }],
    take: 20,
    include: {
      book: true,
      copy: true,
    },
  });

  const rows: StudentBookingRow[] = reservations.map((r) => ({
    id: r.id,
    bookId: r.bookId,
    bookTitle: r.book.title,
    author: r.book.author,
    coverUrl: r.book.coverUrl,
    copyCode: r.copy.copyCode,
    effectiveLocation: r.copy.customLocation || r.book.shelfLocation,
    isTextbook: r.book.isTextbook,
    status: r.status,
    reservedAt: r.reservedAt.toISOString(),
    expiresAt: r.expiresAt.toISOString(),
  }));

  return <StudentBookings bookings={rows} />;
}
