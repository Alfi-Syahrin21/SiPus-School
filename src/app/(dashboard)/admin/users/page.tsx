import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { UsersManager, type UserRow } from '@/components/users-manager';

export default async function AdminUsersPage() {
  const actor = await requireRole([Role.ADMIN]);

  const users = await prisma.user.findMany({
    orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    select: {
      id: true,
      username: true,
      fullName: true,
      role: true,
      className: true,
      isActive: true,
    },
  });

  const rows: UserRow[] = users.map((u) => ({
    ...u,
    activeLoanCount: 0,
  }));

  return <UsersManager mode="admin" currentUserId={actor.id} initialUsers={rows} />;
}
