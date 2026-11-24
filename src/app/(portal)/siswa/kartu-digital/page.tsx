import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function SiswaKartuDigitalPage() {
  await requireRole([Role.SISWA]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Kartu Anggota Digital</CardTitle>
        <CardDescription>Tampilan kartu QR Code Perpustakaan Sekolah &amp; unduh PDF CR80 — Fase 5.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Kartu QR digital dan tombol unduh PDF CR80 akan dibangun pada Fase 5.
      </CardContent>
    </Card>
  );
}

