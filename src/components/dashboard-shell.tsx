'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeftRight,
  BookCopy,
  BookMarked,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  SearchCheck,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { Role } from '@prisma/client';
import { logoutAction } from '@/actions/auth';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface DashboardShellProps {
  user: {
    fullName: string;
    username: string;
    role: Role;
  };
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const adminNavItems: NavItem[] = [
  { label: 'Dashboard Admin', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Akun Pengguna', href: '/admin/users', icon: Users },
  { label: 'Konfigurasi Sistem', href: '/admin/settings', icon: Settings },
  { label: 'Audit Log', href: '/admin/audit-logs', icon: ClipboardList },
];

const petugasNavItems: NavItem[] = [
  { label: 'Dashboard Petugas', href: '/petugas/dashboard', icon: LayoutDashboard },
  { label: 'POS Sirkulasi', href: '/petugas/sirkulasi', icon: ArrowLeftRight },
  { label: 'Pelacakan Eksemplar', href: '/petugas/tracing', icon: SearchCheck },
  { label: 'Katalog & Barcode', href: '/petugas/katalog', icon: BookCopy },
  { label: 'Data Siswa & Kartu', href: '/petugas/anggota', icon: Users },
];

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(pathname.startsWith('/petugas'));

  const isAdmin = user.role === 'ADMIN';

  const renderLinks = (items: NavItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setSidebarOpen(false)}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            active
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          )}
        >
          <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-indigo-600' : 'text-slate-400')} />
          <span>{item.label}</span>
        </Link>
      );
    });

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <Link href={isAdmin ? '/admin/dashboard' : '/petugas/dashboard'} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <BookMarked className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none text-slate-900">SIPus-Sekolah</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Perpustakaan Sekolah</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {isAdmin ? (
          <>
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Tata Kelola Admin
              </p>
              <div className="space-y-1">{renderLinks(adminNavItems)}</div>
            </div>

            <div className="space-y-1 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setBackupOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:bg-slate-50"
              >
                <span>Operasional Cadangan</span>
                {backupOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
              {backupOpen && <div className="space-y-1 pt-1">{renderLinks(petugasNavItems)}</div>}
            </div>
          </>
        ) : (
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Operasional Petugas
            </p>
            <div className="space-y-1">{renderLinks(petugasNavItems)}</div>
          </div>
        )}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-2.5 rounded-lg bg-slate-50 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
            <Badge variant={isAdmin ? 'default' : 'info'}>{user.role}</Badge>
          </div>
          <p className="mt-0.5 truncate font-mono text-xs text-slate-500">{user.username}</p>
        </div>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">SIPus-Sekolah</span>
          <Badge variant={isAdmin ? 'default' : 'info'}>{user.role}</Badge>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

