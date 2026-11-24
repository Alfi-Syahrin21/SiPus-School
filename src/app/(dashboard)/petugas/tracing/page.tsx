import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function PetugasTracingPage() {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pelacakan Buku Tertukar (Exemplar Tracing)</CardTitle>
        <CardDescription>Scan atau input kode eksemplar fisik untuk melacak peminjam aktif dan 5 riwayat terakhir — Fase 3.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Halaman pelacakan kilat &lt; 5 detik akan dibangun pada Fase 3.
      </CardContent>
    </Card>
  );
}

