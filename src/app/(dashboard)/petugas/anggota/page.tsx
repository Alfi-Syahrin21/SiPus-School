import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getLibraryConfig } from '@/lib/system-config';
import { computeStudentClassLabel } from '@/lib/class-level';
import { UsersManager, type UserRow } from '@/components/users-manager';

export default async function PetugasAnggotaPage() {
  const actor = await requireRole([Role.PETUGAS, Role.ADMIN]);

  const [students, config] = await Promise.all([
    prisma.user.findMany({
      where: { role: Role.SISWA },
      orderBy: [{ entryYear: 'desc' }, { major: 'asc' }, { classGroup: 'asc' }, { fullName: 'asc' }],
      select: {
        id: true,
        username: true,
        fullName: true,
        role: true,
        entryYear: true,
        major: true,
        classGroup: true,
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
    }),
    getLibraryConfig(),
  ]);

  const rows: UserRow[] = students.map((s) => ({
    id: s.id,
    username: s.username,
    fullName: s.fullName,
    role: s.role,
    entryYear: s.entryYear,
    major: s.major,
    classGroup: s.classGroup,
    classLabel: computeStudentClassLabel({
      entryYear: s.entryYear,
      major: s.major,
      classGroup: s.classGroup,
      className: s.className,
    }),
    isActive: s.isActive,
    activeLoanCount: s.studentLoans.reduce((acc, l) => acc + l.items.length, 0),
  }));

  return (
    <UsersManager
      mode="petugas"
      currentUserId={actor.id}
      initialUsers={rows}
      majors={config.studentMajors}
      classGroups={config.studentClassGroups}
    />
  );
}
