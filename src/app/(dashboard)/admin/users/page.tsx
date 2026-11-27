import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getLibraryConfig } from '@/lib/system-config';
import { computeStudentClassLabel } from '@/lib/class-level';
import { UsersManager, type UserRow } from '@/components/users-manager';

export default async function AdminUsersPage() {
  const actor = await requireRole([Role.ADMIN]);

  const [users, config] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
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
      },
    }),
    getLibraryConfig(),
  ]);

  const rows: UserRow[] = users.map((u) => ({
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    entryYear: u.entryYear,
    major: u.major,
    classGroup: u.classGroup,
    classLabel:
      u.role === Role.SISWA
        ? computeStudentClassLabel({
            entryYear: u.entryYear,
            major: u.major,
            classGroup: u.classGroup,
            className: u.className,
          })
        : null,
    isActive: u.isActive,
    activeLoanCount: 0,
  }));

  return (
    <UsersManager
      mode="admin"
      currentUserId={actor.id}
      initialUsers={rows}
      majors={config.studentMajors}
      classGroups={config.studentClassGroups}
    />
  );
}
