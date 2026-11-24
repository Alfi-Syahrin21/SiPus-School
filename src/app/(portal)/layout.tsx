import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { PortalNavbar } from '@/components/portal-navbar';

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole([Role.SISWA]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <PortalNavbar
        user={{
          fullName: user.fullName,
          username: user.username,
          className: user.className,
        }}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

