import { BookMarked, Clock, ShieldCheck } from 'lucide-react';
import { LoginForm } from '@/components/login-form';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Panel Kiri: Branding & Info Sekolah (Desktop Only >= 1024px) */}
      <div className="relative hidden w-full flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-10 text-white lg:flex lg:w-1/2">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 shadow-sm">
            <BookMarked className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">SIPus-Sekolah</p>
            <p className="text-xs text-slate-300">Perpustakaan Sekolah</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Sistem Informasi Perpustakaan Sekolah
            </p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              &ldquo;Membaca adalah jembatan ilmu.&rdquo;
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Kelola sirkulasi peminjaman, pelacakan eksemplar fisik, katalog visual siswa, serta
              kartu anggota berbasis QR Code dalam satu platform cepat.
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Clock className="h-4 w-4 text-blue-300" />
              <span>Jam Operasional: Senin – Jumat, 07.00 – 16.00 WIB</span>
            </div>
            <div className="border-t border-white/10 pt-3">
              <p className="mb-1.5 font-semibold text-slate-200">Panduan Login:</p>
              <ul className="space-y-1 text-slate-300">
                <li>
                  • <span className="font-medium text-white">Siswa</span> : Gunakan{' '}
                  <span className="font-mono text-blue-200">NIM</span>
                </li>
                <li>
                  • <span className="font-medium text-white">Petugas</span> : Gunakan{' '}
                  <span className="font-mono text-blue-200">NIP</span>
                </li>
                <li>
                  • <span className="font-medium text-white">Admin</span> : Gunakan username{' '}
                  <span className="font-mono text-blue-200">admin</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          © 2026 Perpustakaan Sekolah — SIPus-Sekolah
        </p>
      </div>

      {/* Panel Kanan: Form Autentikasi */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:bg-white">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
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
                Selamat Datang Kembali
              </h2>
              <p className="text-sm text-slate-500">
                Masuk ke akun perpustakaan Anda menggunakan NIM, NIP, atau Admin.
              </p>
            </div>

            <LoginForm />

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="mb-1 font-semibold text-slate-700">Akun Uji Coba (Seeder):</p>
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
