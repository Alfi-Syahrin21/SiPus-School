import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function SiswaBookingPage() {
  await requireRole([Role.SISWA]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Booking Saya</CardTitle>
        <CardDescription>Status reservasi buku aktif dan batas waktu pengambilan 24 jam — Fase 4.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Daftar reservasi &amp; pembatalan mandiri akan dibangun pada Fase 4.
      </CardContent>
    </Card>
  );
}

