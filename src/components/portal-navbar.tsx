'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookMarked,
  BookOpen,
  CalendarClock,
  ChevronDown,
  KeyRound,
  Library,
  LogOut,
  QrCode,
  User,
} from 'lucide-react';
import { logoutAction } from '@/actions/auth';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ChangePasswordDialog } from '@/components/change-password-dialog';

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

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

          {/* Dropdown Akun Ringkas & Rapi */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
              aria-expanded={menuOpen}
              aria-label="Menu akun siswa"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-700 text-white">
                <User className="h-3.5 w-3.5" />
              </div>
              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[140px] truncate text-xs font-semibold leading-tight text-slate-900">
                  {user.fullName}
                </p>
                <p className="text-[11px] leading-tight text-slate-500">
                  {user.className || user.username}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="border-b border-slate-100 px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-slate-900">{user.fullName}</p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">ID: {user.username}</p>
                  {user.className && (
                    <p className="mt-0.5 text-xs font-medium text-blue-700">{user.className}</p>
                  )}
                </div>

                <div className="space-y-0.5 py-1">
                  <Link
                    href="/siswa/kartu-digital"
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      pathname === '/siswa/kartu-digital'
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-700 hover:bg-slate-100'
                    )}
                  >
                    <QrCode className="h-4 w-4 text-blue-700" />
                    Kartu Anggota Digital
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setChangePwOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4 text-slate-500" />
                    Ubah Password
                  </button>
                </div>

                <div className="border-t border-slate-100 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar
                  </button>
                </div>
              </div>
            )}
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

      {/* Modal Konfirmasi Keluar */}
      <Dialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Konfirmasi Keluar"
        description="Apakah Anda yakin ingin keluar dari Portal Siswa?"
        maxWidthClass="max-w-sm"
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setLogoutConfirmOpen(false)}>
            Batal
          </Button>
          <form action={logoutAction}>
            <Button type="submit" variant="destructive">
              <LogOut className="h-4 w-4" />
              Ya, Keluar
            </Button>
          </form>
        </div>
      </Dialog>
      <ChangePasswordDialog open={changePwOpen} onOpenChange={setChangePwOpen} />
    </>
  );
}
