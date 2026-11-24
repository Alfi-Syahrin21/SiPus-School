import { BookMarked, ShieldCheck, ScanBarcode, QrCode } from 'lucide-react';
import { LoginForm } from '@/components/login-form';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Panel Kiri: Identitas Sistem */}
      <div className="relative hidden w-full flex-col justify-between bg-indigo-950 p-10 text-white lg:flex lg:w-1/2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-sm">
            <BookMarked className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">SIPus-Sekolah</p>
            <p className="text-xs text-indigo-200">Perpustakaan Sekolah</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Sistem Informasi Perpustakaan Sekolah Terintegrasi
          </h1>
          <p className="text-sm leading-relaxed text-indigo-200">
            Sirkulasi peminjaman dan pengembalian cepat dengan barcode scanner, pelacakan
            eksemplar fisik, katalog visual siswa, serta kartu anggota QR Code.
          </p>

          <div className="grid gap-3 pt-2">
            <div className="flex items-center gap-3 rounded-xl border border-indigo-800/70 bg-indigo-900/40 p-3.5">
              <ScanBarcode className="h-5 w-5 shrink-0 text-indigo-300" />
              <div className="text-xs">
                <p className="font-semibold text-white">Sirkulasi Kilat &lt; 15 Detik</p>
                <p className="text-indigo-200">Mendukung USB Barcode Scanner maupun input manual kode singkat.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-indigo-800/70 bg-indigo-900/40 p-3.5">
              <QrCode className="h-5 w-5 shrink-0 text-indigo-300" />
              <div className="text-xs">
                <p className="font-semibold text-white">Portal Siswa & Kartu QR</p>
                <p className="text-indigo-200">Booking buku mandiri, pantau jatuh tempo, dan unduh kartu CR80.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-indigo-800/70 bg-indigo-900/40 p-3.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-300" />
              <div className="text-xs">
                <p className="font-semibold text-white">Kontrol Akses Berbasis Peran</p>
                <p className="text-indigo-200">Pemisahan hak akses Admin, Petugas, dan Siswa lengkap dengan Audit Log.</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-indigo-300">
          © 2026 Perpustakaan Sekolah — SIPus-Sekolah
        </p>
      </div>

      {/* Panel Kanan: Form Login */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-10 sm:px-6">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <BookMarked className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">SIPus-Sekolah</h1>
              <p className="text-xs text-slate-500">Perpustakaan Sekolah</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-6 space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Masuk ke Akun Anda
              </h2>
              <p className="text-sm text-slate-500">
                Gunakan username <span className="font-medium text-slate-700">admin</span>,{' '}
                <span className="font-medium text-slate-700">NIP</span> Petugas, atau{' '}
                <span className="font-medium text-slate-700">NIM</span> Siswa.
              </p>
            </div>

            <LoginForm />

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="font-semibold text-slate-700 mb-1">Akun Uji Coba (Seeder):</p>
              <ul className="space-y-0.5 font-mono text-[11px]">
                <li>Admin   : admin / admin123</li>
                <li>Petugas : 198501012010011001 / petugas123</li>
                <li>Siswa   : 231402028 / siswa123</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

