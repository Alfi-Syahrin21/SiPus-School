import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function PetugasSirkulasiPage() {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>POS Sirkulasi Cepat</CardTitle>
        <CardDescription>Peminjaman, pengembalian, denda otomatis, dan penyelesaian booking — Fase 3.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Layar transaksi cepat dengan dukungan USB Barcode Scanner &amp; input kode singkat BKA-xxxx akan dibangun pada Fase 3.
      </CardContent>
    </Card>
  );
}

