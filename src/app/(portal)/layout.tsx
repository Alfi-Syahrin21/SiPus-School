import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { computeStudentClassLabel } from '@/lib/class-level';
import { PortalNavbar } from '@/components/portal-navbar';

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole([Role.SISWA]);

  const [studentRow, activeLoanCount, activeBookingCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { entryYear: true, major: true, classGroup: true, className: true },
    }),
    prisma.loanItem.count({
      where: {
        returnedAt: null,
        loan: { studentId: user.id },
      },
    }),
    prisma.reservation.count({
      where: {
        studentId: user.id,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
    }),
  ]);

  const classLabel = studentRow ? computeStudentClassLabel(studentRow) : user.className;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <PortalNavbar
        user={{
          fullName: user.fullName,
          username: user.username,
          className: classLabel,
        }}
        activeLoanCount={activeLoanCount}
        activeBookingCount={activeBookingCount}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-20 pt-6 sm:px-6 md:pb-8 lg:px-8">
        {children}
      </main>
    </div>
  );
}
