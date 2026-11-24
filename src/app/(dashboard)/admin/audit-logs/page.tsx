import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function AdminAuditLogsPage() {
  await requireRole([Role.ADMIN]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit Log Sistem</CardTitle>
        <CardDescription>Pemantauan seluruh aktivitas penting sistem dengan filter — Fase 5.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Pencatatan log sudah aktif sejak Fase 1; halaman tabel &amp; filter lengkap akan dibangun pada Fase 5.
      </CardContent>
    </Card>
  );
}

