import { BookMarked, CalendarClock } from 'lucide-react';
import { LoginClock } from '@/components/login-clock';
import { LoginForm } from '@/components/login-form';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? '';

  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-6 text-white sm:p-10">
      {/* Ujung Kiri Atas: Icon Buku + Tulisan SIPus-Sekolah */}
      <header className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 shadow-sm">
          <BookMarked className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight leading-none text-white">
            SIPus-Sekolah
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Sistem Informasi Perpustakaan Sekolah
          </p>
        </div>
      </header>

      {/* Tengah Page: Jam Operasional -> Form Login -> Jam Saat Ini */}
      <main className="mx-auto flex w-full max-w-[420px] flex-col items-center justify-center space-y-5 py-6">
        <div className="inline-flex items-center justify-center gap-2 text-center text-sm text-slate-200 sm:text-base">
          <CalendarClock className="h-4 w-4 shrink-0 text-blue-300" />
          <span>
            Jam Operasional:{' '}
            <strong className="font-semibold text-white">
              Senin – Sabtu, 08.00 – 16.00 WIB
            </strong>
          </span>
        </div>

        <div className="w-full rounded-2xl border border-white/15 bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
          <LoginForm callbackUrl={callbackUrl} />
        </div>

        <LoginClock />
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-slate-400">
        © 2026 Perpustakaan Sekolah — SIPus-Sekolah
      </footer>
    </div>
  );
}
