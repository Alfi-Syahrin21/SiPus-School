import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { UsersManager, type UserRow } from '@/components/users-manager';

export default async function PetugasAnggotaPage() {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  const students = await prisma.user.findMany({
    where: { role: Role.SISWA },
    orderBy: [{ className: 'asc' }, { fullName: 'asc' }],
    select: {
      id: true,
      username: true,
      fullName: true,
      role: true,
      className: true,
      isActive: true,
      studentLoans: {
        select: {
          items: {
            where: { returnedAt: null },
            select: { id: true },
          },
        },
      },
    },
  });

  const rows: UserRow[] = students.map((s) => ({
    id: s.id,
    username: s.username,
    fullName: s.fullName,
    role: s.role,
    className: s.className,
    isActive: s.isActive,
    activeLoanCount: s.studentLoans.reduce((acc, l) => acc + l.items.length, 0),
  }));

  return <UsersManager mode="petugas" currentUserId={actor.id} initialUsers={rows} />;
}
