import { CopyStatus, ReservationStatus } from '@prisma/client';
import { prisma } from './prisma';

/**
 * Lazy Expiration Check:
 * Mengubah reservasi ACTIVE yang melewati expiresAt menjadi EXPIRED
 * dan membebaskan unit book_copies kembali ke status AVAILABLE.
 */
export async function expireStaleReservations(): Promise<number> {
  const now = new Date();
  const expired = await prisma.reservation.findMany({
    where: {
      status: ReservationStatus.ACTIVE,
      expiresAt: { lt: now },
    },
    select: { id: true, copyId: true },
  });

  if (expired.length === 0) {
    return 0;
  }

  const reservationIds = expired.map((r) => r.id);
  const copyIds = expired.map((r) => r.copyId);

  await prisma.$transaction([
    prisma.reservation.updateMany({
      where: {
        id: { in: reservationIds },
        status: ReservationStatus.ACTIVE,
      },
      data: { status: ReservationStatus.EXPIRED },
    }),
    prisma.bookCopy.updateMany({
      where: {
        id: { in: copyIds },
        status: CopyStatus.RESERVED,
      },
      data: { status: CopyStatus.AVAILABLE },
    }),
  ]);

  return expired.length;
}

