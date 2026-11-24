import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { DashboardShell } from '@/components/dashboard-shell';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole([Role.ADMIN, Role.PETUGAS]);

  return (
    <DashboardShell
      user={{
        fullName: user.fullName,
        username: user.username,
        role: user.role,
      }}
    >
      {children}
    </DashboardShell>
  );
}

