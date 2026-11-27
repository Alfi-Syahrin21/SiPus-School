import { ExtensionStatus, ReservationStatus, Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { expireStaleReservations } from '@/lib/reservations';
import { computeStudentClassLabel } from '@/lib/class-level';
import {
  PosCirculation,
  type ActiveReservationRow,
  type AutoExtensionRow,
} from '@/components/pos-circulation';

export default async function PetugasSirkulasiPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; copy?: string }>;
}) {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  await expireStaleReservations();
  const params = await searchParams;

  const [reservations, extensions] = await Promise.all([
    prisma.reservation.findMany({
      where: { status: ReservationStatus.ACTIVE },
      orderBy: { reservedAt: 'asc' },
      include: {
        student: true,
        book: true,
        copy: true,
      },
    }),
    prisma.loanItem.findMany({
      where: {
        returnedAt: null,
        extensionStatus: ExtensionStatus.APPROVED,
      },
      orderBy: { dueDate: 'desc' },
      take: 15,
      include: {
        copy: { include: { book: true } },
        loan: { include: { student: true } },
      },
    }),
  ]);

  const activeReservations: ActiveReservationRow[] = reservations.map((r) => ({
    id: r.id,
    studentId: r.studentId,
    studentName: r.student.fullName,
    studentUsername: r.student.username,
    studentClassName: computeStudentClassLabel(r.student),
    bookTitle: r.book.title,
    copyId: r.copyId,
    copyCode: r.copy.copyCode,
    effectiveLocation: r.copy.customLocation || r.book.shelfLocation,
    reservedAt: r.reservedAt.toISOString(),
    expiresAt: r.expiresAt.toISOString(),
  }));

  const recentExtensions: AutoExtensionRow[] = extensions.map((ext) => ({
    id: ext.id,
    copyCode: ext.copy.copyCode,
    bookTitle: ext.copy.book.title,
    studentName: ext.loan.student.fullName,
    studentUsername: ext.loan.student.username,
    dueDate: ext.dueDate ? ext.dueDate.toISOString() : '',
  }));

  return (
    <PosCirculation
      activeReservations={activeReservations}
      recentExtensions={recentExtensions}
      initialStudentNim={params.student}
      initialCopyCode={params.copy}
    />
  );
}
