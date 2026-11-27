'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeftRight,
  BookCopy,
  BookMarked,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  SearchCheck,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { Role } from '@prisma/client';
import { logoutAction } from '@/actions/auth';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ChangePasswordDialog } from '@/components/change-password-dialog';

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

const operasionalNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/petugas/dashboard', icon: LayoutDashboard },
  { label: 'Sirkulasi (POS)', href: '/petugas/sirkulasi', icon: ArrowLeftRight },
  { label: 'Pelacakan Buku', href: '/petugas/tracing', icon: SearchCheck },
  { label: 'Katalog & Stok', href: '/petugas/katalog', icon: BookCopy },
  { label: 'Data Siswa & QR', href: '/petugas/anggota', icon: Users },
];

const adminNavItems: NavItem[] = [
  { label: 'Dashboard Admin', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Akun Pengguna', href: '/admin/users', icon: Users },
  { label: 'Konfigurasi Sistem', href: '/admin/settings', icon: Settings },
  { label: 'Audit Log', href: '/admin/audit-logs', icon: ClipboardList },
];

const routeTitles: Record<string, string[]> = {
  '/admin/dashboard': ['Tata Kelola', 'Dashboard Admin'],
  '/admin/users': ['Tata Kelola', 'Akun Pengguna'],
  '/admin/settings': ['Tata Kelola', 'Konfigurasi Sistem'],
  '/admin/audit-logs': ['Tata Kelola', 'Audit Log'],
  '/petugas/dashboard': ['Operasional', 'Dashboard'],
  '/petugas/sirkulasi': ['Operasional', 'POS Sirkulasi'],
  '/petugas/tracing': ['Operasional', 'Pelacakan Eksemplar'],
  '/petugas/katalog': ['Operasional', 'Katalog & Stok'],
  '/petugas/anggota': ['Operasional', 'Data Siswa & QR'],
};

function getBreadcrumb(pathname: string): string[] {
  if (routeTitles[pathname]) {
    return routeTitles[pathname];
  }
  if (pathname.startsWith('/petugas/katalog/')) {
    return ['Operasional', 'Katalog & Stok', 'Detail Eksemplar'];
  }
  return ['SIPus-Sekolah'];
}

function RealtimeClock() {
  const [timeText, setTimeText] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(now);
      setTimeText(`${formatted} WIB`);
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono text-slate-600 sm:flex">
      <Clock className="h-3.5 w-3.5 text-slate-400" />
      <span>{timeText || 'Memuat waktu...'}</span>
    </div>
  );
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(true);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);

  const isAdmin = user.role === 'ADMIN';
  const breadcrumbs = getBreadcrumb(pathname);

  const renderLinks = (items: NavItem[], isCollapsed: boolean) =>
    items.map((item) => {
      const Icon = item.icon;
      const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileOpen(false)}
          title={isCollapsed ? item.label : undefined}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            isCollapsed && 'justify-center px-2',
            active
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          )}
        >
          <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-white' : 'text-slate-400')} />
          {!isCollapsed && <span className="truncate">{item.label}</span>}
        </Link>
      );
    });

  const renderSidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-white">
      <div
        className={cn(
          'flex h-16 items-center border-b border-slate-200 px-4',
          isCollapsed ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <Link
          href={isAdmin ? '/admin/dashboard' : '/petugas/dashboard'}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <BookMarked className="h-4 w-4" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-none text-slate-900">SIPus-Sekolah</p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">Perpustakaan Sekolah</p>
            </div>
          )}
        </Link>

        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Operasional
            </p>
          )}
          <div className="space-y-1">{renderLinks(operasionalNavItems, isCollapsed)}</div>
        </div>

        {isAdmin && (
          <div className="space-y-1 border-t border-slate-200 pt-4">
            {!isCollapsed ? (
              <button
                type="button"
                onClick={() => setAdminMenuOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:bg-slate-50 cursor-pointer"
              >
                <span>Tata Kelola Admin</span>
                {adminMenuOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              <p className="text-center text-[10px] font-semibold uppercase text-slate-400">Admin</p>
            )}
            {(isCollapsed || adminMenuOpen) && (
              <div className="space-y-1 pt-1">{renderLinks(adminNavItems, isCollapsed)}</div>
            )}
          </div>
        )}
      </nav>

      <div className="border-t border-slate-200 p-3">
        {!isCollapsed ? (
          <div className="mb-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
              <Badge variant={isAdmin ? 'warning' : 'default'}>{user.role}</Badge>
            </div>
            <p className="mt-0.5 truncate font-mono text-xs text-slate-500">{user.username}</p>
          </div>
        ) : (
          <div className="mb-2.5 flex justify-center">
            <Badge variant={isAdmin ? 'warning' : 'default'}>{user.role.slice(0, 3)}</Badge>
          </div>
        )}

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setChangePwOpen(true)}
            title={isCollapsed ? 'Ubah Password' : undefined}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer',
              isCollapsed && 'px-2'
            )}
          >
            <KeyRound className="h-4 w-4 shrink-0 text-slate-500" />
            {!isCollapsed && <span>Ubah Password</span>}
          </button>

          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            title={isCollapsed ? 'Keluar' : undefined}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer',
              isCollapsed && 'px-2'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex flex-1">
        {/* Desktop Sidebar (260px <-> 72px) */}
        <aside
          className={cn(
            'hidden shrink-0 border-r border-slate-200 transition-all duration-200 lg:block',
            collapsed ? 'w-[72px]' : 'w-[260px]'
          )}
        >
          <div className="sticky top-0 h-screen">{renderSidebarContent(collapsed)}</div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 w-[260px] max-w-[82vw] border-r border-slate-200 shadow-xl">
              {renderSidebarContent(false)}
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header Konten 64px: Breadcrumb kiri + Jam Digital real-time kanan */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:inline-flex cursor-pointer"
                aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-5 w-5" />
                ) : (
                  <PanelLeftClose className="h-5 w-5" />
                )}
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm truncate">
                {breadcrumbs.map((crumb, idx) => (
                  <span key={crumb} className="flex items-center gap-1.5 truncate">
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                    <span
                      className={cn(
                        'truncate',
                        idx === breadcrumbs.length - 1
                          ? 'font-semibold text-slate-900'
                          : 'text-slate-500'
                      )}
                    >
                      {crumb}
                    </span>
                  </span>
                ))}
              </nav>
            </div>

            <RealtimeClock />
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>

      {/* Modal Konfirmasi Keluar */}
      <Dialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Konfirmasi Keluar"
        description="Apakah Anda yakin ingin keluar dari sesi saat ini?"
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
    </div>
  );
}
