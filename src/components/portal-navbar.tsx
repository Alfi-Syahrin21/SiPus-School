'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookMarked,
  BookOpen,
  CalendarClock,
  Library,
  LogOut,
  QrCode,
} from 'lucide-react';
import { logoutAction } from '@/actions/auth';
import { cn } from '@/lib/utils';

interface PortalNavbarProps {
  user: {
    fullName: string;
    username: string;
    className: string | null;
  };
  activeLoanCount: number;
  activeBookingCount: number;
}

export function PortalNavbar({
  user,
  activeLoanCount,
  activeBookingCount,
}: PortalNavbarProps) {
  const pathname = usePathname();

  const desktopLinks = [
    { label: 'Katalog Buku', href: '/siswa/katalog', icon: Library, badge: 0 },
    { label: 'Pinjaman Saya', href: '/siswa/pinjaman-saya', icon: BookOpen, badge: activeLoanCount },
    {
      label: 'Booking Saya',
      href: '/siswa/booking-saya',
      icon: CalendarClock,
      badge: activeBookingCount,
    },
  ];

  const mobileTabs = [
    { label: 'Katalog', href: '/siswa/katalog', icon: Library, badge: 0 },
    { label: 'Pinjaman', href: '/siswa/pinjaman-saya', icon: BookOpen, badge: activeLoanCount },
    { label: 'Booking', href: '/siswa/booking-saya', icon: CalendarClock, badge: activeBookingCount },
    { label: 'Kartu QR', href: '/siswa/kartu-digital', icon: QrCode, badge: 0 },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/siswa/katalog" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <BookMarked className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-none text-slate-900">SIPus-Sekolah</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Perpustakaan Sekolah</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {desktopLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-700 px-1.5 text-[11px] font-semibold text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/siswa/kartu-digital"
              className={cn(
                'hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                pathname === '/siswa/kartu-digital'
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              )}
            >
              <QrCode className="h-3.5 w-3.5" />
              Kartu Digital
            </Link>

            <div className="hidden text-right md:block">
              <p className="text-sm font-semibold leading-tight text-slate-900">{user.fullName}</p>
              <p className="text-xs text-slate-500">
                <span className="font-mono">{user.username}</span>
                {user.className ? ` • ${user.className}` : ''}
              </p>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                title="Keluar"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Bottom Navigation Bar (Mobile < 768px) */}
      <nav
        aria-label="Navigasi Portal Siswa Mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors',
                active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
              )}
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {item.badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-700 px-1 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
