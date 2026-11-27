'use client';

import { useState, useTransition } from 'react';
import { GraduationCap, KeyRound, Save, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import {
  changeAdminPasswordAction,
  updateSystemConfigsAction,
} from '@/actions/settings';
import type { LibraryConfigValues } from '@/lib/system-config';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export function AdminSettingsForm({
  initialConfig,
}: {
  initialConfig: LibraryConfigValues;
}) {
  const [isPending, startTransition] = useTransition();

  // Kebijakan Peminjaman & Reservasi
  const [loanDurationDays, setLoanDurationDays] = useState(
    String(initialConfig.loanDurationDays)
  );
  const [extensionDays, setExtensionDays] = useState(String(initialConfig.extensionDays));
  const [bookingExpiryHours, setBookingExpiryHours] = useState(
    String(initialConfig.bookingExpiryHours)
  );
  const [maxActiveBookings, setMaxActiveBookings] = useState(
    String(initialConfig.maxActiveBookings)
  );

  // Kebijakan Denda
  const [finePerDay, setFinePerDay] = useState(String(initialConfig.finePerDay));
  const [maxFineAmount, setMaxFineAmount] = useState(String(initialConfig.maxFineAmount));

  // Pengaturan Jurusan & Lokal Kelas
  const [studentMajors, setStudentMajors] = useState(initialConfig.studentMajors.join(', '));
  const [studentClassGroups, setStudentClassGroups] = useState(
    initialConfig.studentClassGroups.join(', ')
  );

  const [confirmOpen, setConfirmOpen] = useState(false);

  // Ubah Password Admin
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSaveConfirmed = () => {
    const fd = new FormData();
    fd.set('loanDurationDays', loanDurationDays);
    fd.set('extensionDays', extensionDays);
    fd.set('bookingExpiryHours', bookingExpiryHours);
    fd.set('maxActiveBookings', maxActiveBookings);
    fd.set('finePerDay', finePerDay);
    fd.set('maxFineAmount', maxFineAmount);
    fd.set('studentMajors', studentMajors);
    fd.set('studentClassGroups', studentClassGroups);

    startTransition(async () => {
      const res = await updateSystemConfigsAction(fd);
      if (res.ok) {
        toast.success(res.message);
        setConfirmOpen(false);
      } else {
        toast.error(res.error ?? 'Gagal menyimpan konfigurasi.');
      }
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.set('currentPassword', currentPassword);
    fd.set('newPassword', newPassword);
    fd.set('confirmPassword', confirmPassword);

    startTransition(async () => {
      const res = await changeAdminPasswordAction(fd);
      if (res.ok) {
        toast.success(res.message);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(res.error ?? 'Gagal mengganti password.');
      }
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Konfigurasi Kebijakan Sistem
        </h1>
        <p className="text-sm text-slate-500">
          Atur durasi peminjaman, batas booking, tarif denda, serta daftar jurusan &amp; lokal kelas.
        </p>
      </div>

      {/* Form Konfigurasi */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setConfirmOpen(true);
        }}
        className="space-y-6"
      >
        <Card>
          <CardHeader>
            <CardTitle>1. Kebijakan Peminjaman &amp; Reservasi</CardTitle>
            <CardDescription>
              Berlaku untuk buku reguler (Buku Paket Belajar tidak memiliki batas waktu 7 hari).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Durasi Pinjam Default (Hari)
              </label>
              <Input
                type="number"
                min={1}
                max={90}
                required
                value={loanDurationDays}
                onChange={(e) => setLoanDurationDays(e.target.value)}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Durasi Perpanjangan (Hari)
              </label>
              <Input
                type="number"
                min={1}
                max={30}
                required
                value={extensionDays}
                onChange={(e) => setExtensionDays(e.target.value)}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Batas Waktu Ambil Booking (Jam)
              </label>
              <Input
                type="number"
                min={1}
                max={168}
                required
                value={bookingExpiryHours}
                onChange={(e) => setBookingExpiryHours(e.target.value)}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Maks. Booking Aktif per Siswa
              </label>
              <Input
                type="number"
                min={1}
                max={10}
                required
                value={maxActiveBookings}
                onChange={(e) => setMaxActiveBookings(e.target.value)}
                className="font-mono"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Kebijakan Denda Keterlambatan</CardTitle>
            <CardDescription>
              Dihitung otomatis saat buku reguler dikembalikan melewati jatuh tempo.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Tarif Denda per Hari (Rp)
              </label>
              <Input
                type="number"
                min={0}
                max={100000}
                step={100}
                required
                value={finePerDay}
                onChange={(e) => setFinePerDay(e.target.value)}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Batas Maksimal Denda per Buku (Rp)
              </label>
              <Input
                type="number"
                min={0}
                max={10000000}
                step={500}
                required
                value={maxFineAmount}
                onChange={(e) => setMaxFineAmount(e.target.value)}
                className="font-mono"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-blue-700" />
              3. Pengaturan Jurusan &amp; Lokal Kelas Siswa
            </CardTitle>
            <CardDescription>
              Digunakan pada dropdown pembuatan/edit akun siswa. Tingkat (X, XI, XII) naik otomatis
              setiap bulan Juli berdasarkan Tahun Masuk siswa.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Daftar Jurusan (pisahkan dengan koma)
              </label>
              <Input
                required
                value={studentMajors}
                onChange={(e) => setStudentMajors(e.target.value)}
                placeholder="MIPA, IPS"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Daftar Lokal Kelas (pisahkan dengan koma)
              </label>
              <Input
                required
                value={studentClassGroups}
                onChange={(e) => setStudentClassGroups(e.target.value)}
                placeholder="1, 2, 3, 4, 5, 6, 7, 8"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isPending}>
            <Save className="h-4 w-4" />
            Simpan Konfigurasi
          </Button>
        </div>
      </form>

      {/* Keamanan Akun Admin */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-blue-700" />
            Keamanan Akun Admin
          </CardTitle>
          <CardDescription>
            Disarankan mengganti password default demi keamanan sistem.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Password Saat Ini</label>
              <Input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Password Baru</label>
              <Input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Ulangi Password Baru
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit" variant="primary" disabled={isPending}>
                Ubah Password Admin
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Dialog Konfirmasi Simpan Konfigurasi */}
      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Konfirmasi Perubahan Konfigurasi"
        description="Perubahan akan langsung berlaku pada transaksi dan form akun berikutnya."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Pastikan nilai durasi pinjam (<strong>{loanDurationDays} hari</strong>), perpanjangan (
              <strong>+{extensionDays} hari</strong>), maks. booking (
              <strong>{maxActiveBookings}</strong>), denda (
              <strong className="font-mono">Rp{Number(finePerDay).toLocaleString('id-ID')}</strong>
              /hari), serta daftar jurusan/lokal sudah sesuai kebijakan sekolah.
            </span>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Batal
            </Button>
            <Button disabled={isPending} onClick={handleSaveConfirmed}>
              {isPending ? 'Menyimpan...' : 'Ya, Terapkan Sekarang'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
