import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function PetugasKatalogPage() {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Manajemen Katalog Buku &amp; Barcode</CardTitle>
        <CardDescription>CRUD Master Buku, unggah sampul, generate kode BKA-xxxx, dan cetak label barcode — Fase 2.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Modul katalog &amp; manajemen eksemplar akan dibangun pada Fase 2.
      </CardContent>
    </Card>
  );
}

