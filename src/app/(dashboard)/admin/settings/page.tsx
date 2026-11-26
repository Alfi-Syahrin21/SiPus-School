import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { getLibraryConfig } from '@/lib/system-config';
import { AdminSettingsForm } from '@/components/admin-settings-form';

export default async function AdminSettingsPage() {
  await requireRole([Role.ADMIN]);
  const config = await getLibraryConfig();

  return <AdminSettingsForm initialConfig={config} />;
}
