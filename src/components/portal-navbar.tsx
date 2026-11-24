'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookMarked,
  BookOpen,
  CalendarClock,
  CreditCard,
  Library,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { logoutAction } from '@/actions/auth';
import { cn } from '@/lib/utils';

interface PortalNavbarProps {
  user: {
    fullName: string;
    username: string;
    className: string | null;
  };
}

const portalLinks = [
  { label: 'Katalog Buku', href: '/siswa/katalog', icon: Library },
  { label: 'Pinjaman Saya', href: '/siswa/pinjaman-saya', icon: BookOpen },
  { label: 'Booking Saya', href: '/siswa/booking-saya', icon: CalendarClock },
  { label: 'Kartu Digital', href: '/siswa/kartu-digital', icon: CreditCard },
];

export function PortalNavbar({ user }: PortalNavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/siswa/katalog" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <BookMarked className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-none text-slate-900">SIPus-Sekolah</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Portal Siswa</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {portalLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <div className="text-right">
            <p className="text-sm font-semibold leading-tight text-slate-900">{user.fullName}</p>
            <p className="text-xs text-slate-500">
              {user.username}
              {user.className ? ` • ${user.className}` : ''}
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Menu portal siswa"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="mb-3 rounded-lg bg-slate-50 px-3 py-2">
            <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
            <p className="text-xs text-slate-500">
              {user.username}
              {user.className ? ` • ${user.className}` : ''}
            </p>
          </div>
          <nav className="space-y-1">
            {portalLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium',
                    active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <form action={logoutAction} className="mt-3 border-t border-slate-200 pt-3">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </div>
      )}
    </header>
  );
}

