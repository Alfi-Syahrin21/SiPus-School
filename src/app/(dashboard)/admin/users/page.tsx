import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function AdminUsersPage() {
  await requireRole([Role.ADMIN]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Manajemen Akun Pengguna</CardTitle>
        <CardDescription>Kelola akun Petugas (NIP) dan Siswa (NIM) — akan dilengkapi pada Fase 2.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Fitur tambah, ubah, nonaktifkan akun, dan reset password sedang disiapkan untuk fase berikutnya.
      </CardContent>
    </Card>
  );
}

