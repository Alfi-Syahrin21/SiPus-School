import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function PetugasAnggotaPage() {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Siswa &amp; Cetak Kartu Anggota QR</CardTitle>
        <CardDescription>Kelola akun siswa (NIM) dan unduh PDF Kartu Anggota QR ukuran CR80 — Fase 2 &amp; Fase 5.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Manajemen akun siswa akan dibuat pada Fase 2 dan fitur cetak PDF QR Code pada Fase 5.
      </CardContent>
    </Card>
  );
}

