import { ReservationStatus, Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calculateFine } from '@/lib/fine-calculator';
import { expireStaleReservations } from '@/lib/reservations';
import { getLibraryConfig } from '@/lib/system-config';
import {
  StudentLoans,
  type StudentActiveLoanRow,
  type StudentLoanHistoryRow,
} from '@/components/student-loans';

export default async function SiswaPinjamanPage() {
  const user = await requireRole([Role.SISWA]);
  await expireStaleReservations();

  const now = new Date();
  const [items, config] = await Promise.all([
    prisma.loanItem.findMany({
      where: { loan: { studentId: user.id } },
      orderBy: [{ returnedAt: 'asc' }, { borrowedAt: 'desc' }],
      include: {
        loan: true,
        copy: {
          include: {
            book: {
              include: {
                reservations: {
                  where: {
                    status: ReservationStatus.ACTIVE,
                    studentId: { not: user.id },
                  },
                  select: { id: true },
                  take: 1,
                },
              },
            },
          },
        },
      },
    }),
    getLibraryConfig(),
  ]);

  const activeLoans: StudentActiveLoanRow[] = [];
  const historyLoans: StudentLoanHistoryRow[] = [];

  for (const item of items) {
    if (!item.returnedAt) {
      const fine = calculateFine(item.dueDate, now, config);
      const diffDays = item.dueDate
        ? Math.max(
            0,
            Math.floor((item.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
          )
        : 0;

      activeLoans.push({
        id: item.id,
        loanCode: item.loan.loanCode,
        copyCode: item.copy.copyCode,
        bookId: item.copy.book.id,
        bookTitle: item.copy.book.title,
        author: item.copy.book.author,
        coverUrl: item.copy.book.coverUrl,
        isTextbook: item.copy.book.isTextbook,
        borrowedAt: item.borrowedAt.toISOString(),
        dueDate: item.dueDate ? item.dueDate.toISOString() : null,
        extendedCount: item.extendedCount,
        isOverdue: fine.isOverdue,
        overdueDays: fine.overdueDays,
        daysRemaining: diffDays,
        estimatedFine: fine.fineAmount,
        hasOtherBooking: item.copy.book.reservations.length > 0,
      });
    } else {
      historyLoans.push({
        id: item.id,
        loanCode: item.loan.loanCode,
        copyCode: item.copy.copyCode,
        bookTitle: item.copy.book.title,
        borrowedAt: item.borrowedAt.toISOString(),
        returnedAt: item.returnedAt.toISOString(),
        fineAmount: item.fineAmount,
        isFinePaid: item.isFinePaid,
      });
    }
  }

  return (
    <StudentLoans
      activeLoans={activeLoans}
      historyLoans={historyLoans}
      extensionDays={config.extensionDays}
    />
  );
}
