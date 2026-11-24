import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function SiswaPinjamanPage() {
  await requireRole([Role.SISWA]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pinjaman Saya</CardTitle>
        <CardDescription>Pantau buku yang sedang dipinjam, sisa hari jatuh tempo, estimasi denda, dan perpanjangan +3 hari — Fase 4.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Daftar pinjaman aktif &amp; perpanjangan otomatis akan dibangun pada Fase 4.
      </CardContent>
    </Card>
  );
}

