import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function AdminSettingsPage() {
  await requireRole([Role.ADMIN]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Konfigurasi Sistem</CardTitle>
        <CardDescription>Pengaturan durasi pinjam, perpanjangan, tarif &amp; batas denda, serta masa booking — Fase 5.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Parameter default sudah di-seed di tabel system_configs dan antarmuka pengaturannya akan dibuat pada Fase 5.
      </CardContent>
    </Card>
  );
}

