'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  Info,
  KeyRound,
  Pencil,
  Plus,
  QrCode,
  Search,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { Role } from '@prisma/client';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import {
  createUserAction,
  resetUserPasswordAction,
  toggleUserActiveAction,
  updateUserAction,
} from '@/actions/users';
import {
  computeStudentClassLabel,
  getDefaultEntryYearOptions,
} from '@/lib/class-level';
import { DigitalMemberCard } from '@/components/digital-member-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface UserRow {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  entryYear: number | null;
  major: string | null;
  classGroup: string | null;
  classLabel: string | null;
  isActive: boolean;
  activeLoanCount: number;
}

interface UsersManagerProps {
  mode: 'admin' | 'petugas';
  currentUserId: string;
  initialUsers: UserRow[];
  majors: string[];
  classGroups: string[];
}

export function UsersManager({
  mode,
  currentUserId,
  initialUsers,
  majors,
  classGroups,
}: UsersManagerProps) {
  const isAdminMode = mode === 'admin';
  const [isPending, startTransition] = useTransition();

  const yearOptions = useMemo(() => getDefaultEntryYearOptions(), []);
  const defaultEntryYear = yearOptions[1] ?? new Date().getFullYear();

  const [roleFilter, setRoleFilter] = useState<'ALL' | 'PETUGAS' | 'SISWA'>(
    isAdminMode ? 'ALL' : 'SISWA'
  );
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [formRole, setFormRole] = useState<Role>('SISWA');
  const [formUsername, setFormUsername] = useState('');
  const [formFullName, setFormFullName] = useState('');
  const [formEntryYear, setFormEntryYear] = useState<string>(String(defaultEntryYear));
  const [formMajor, setFormMajor] = useState<string>(majors[0] ?? 'MIPA');
  const [formClassGroup, setFormClassGroup] = useState<string>(classGroups[0] ?? '1');

  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [cardPreview, setCardPreview] = useState<{
    user: UserRow;
    qrDataUrl: string;
  } | null>(null);

  const classOptions = useMemo(() => {
    const classes = new Set<string>();
    for (const u of initialUsers) {
      if (u.role === 'SISWA' && u.classLabel) {
        classes.add(u.classLabel);
      }
    }
    return Array.from(classes).sort();
  }, [initialUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialUsers.filter((u) => {
      if (isAdminMode) {
        if (roleFilter === 'PETUGAS' && u.role !== 'PETUGAS') return false;
        if (roleFilter === 'SISWA' && u.role !== 'SISWA') return false;
      } else {
        if (u.role !== 'SISWA') return false;
      }

      if (classFilter !== 'ALL' && u.classLabel !== classFilter) return false;

      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.classLabel?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [initialUsers, isAdminMode, roleFilter, classFilter, searchQuery]);

  const previewComputedClass = useMemo(() => {
    const yr = Number.parseInt(formEntryYear, 10);
    if (Number.isNaN(yr)) return null;
    return computeStudentClassLabel({
      entryYear: yr,
      major: formMajor,
      classGroup: formClassGroup,
    });
  }, [formEntryYear, formMajor, formClassGroup]);

  const handleOpenCardPreview = async (user: UserRow) => {
    try {
      const qrDataUrl = await QRCode.toDataURL(user.username, {
        width: 320,
        margin: 1,
        errorCorrectionLevel: 'M',
      });
      setCardPreview({ user, qrDataUrl });
    } catch {
      toast.error('Gagal membuat pratinjau QR Code.');
    }
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setFormRole(isAdminMode && roleFilter === 'PETUGAS' ? 'PETUGAS' : 'SISWA');
    setFormUsername('');
    setFormFullName('');
    setFormEntryYear(String(defaultEntryYear));
    setFormMajor(majors[0] ?? 'MIPA');
    setFormClassGroup(classGroups[0] ?? '1');
    setFormOpen(true);
  };

  const openEditModal = (user: UserRow) => {
    setEditingUser(user);
    setFormRole(user.role);
    setFormUsername(user.username);
    setFormFullName(user.fullName);
    setFormEntryYear(String(user.entryYear ?? defaultEntryYear));
    setFormMajor(user.major ?? majors[0] ?? 'MIPA');
    setFormClassGroup(user.classGroup ?? classGroups[0] ?? '1');
    setFormOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    if (editingUser) fd.set('id', editingUser.id);
    fd.set('role', isAdminMode ? formRole : 'SISWA');
    fd.set('username', formUsername);
    fd.set('fullName', formFullName);
    fd.set('entryYear', formEntryYear);
    fd.set('major', formMajor);
    fd.set('classGroup', formClassGroup);

    startTransition(async () => {
      const res = editingUser ? await updateUserAction(fd) : await createUserAction(fd);
      if (res.ok) {
        toast.success(res.message ?? 'Berhasil disimpan.');
        setFormOpen(false);
      } else {
        toast.error(res.error ?? 'Terjadi kesalahan.');
      }
    });
  };

  const handleToggleActive = (user: UserRow) => {
    startTransition(async () => {
      const res = await toggleUserActiveAction(user.id);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    startTransition(async () => {
      const res = await resetUserPasswordAction(resetTarget.id, newPassword);
      if (res.ok) {
        toast.success(res.message);
        setResetTarget(null);
        setNewPassword('');
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isAdminMode ? 'Kelola Akun Petugas & Siswa' : 'Data Anggota Siswa'}
          </h1>
          <p className="text-sm text-slate-500">
            {isAdminMode
              ? 'Kelola akun Petugas dan Siswa, angkatan/kelas otomatis, status aktif, serta reset password.'
              : 'Daftarkan akun Siswa, kelola tahun masuk & kelas otomatis, serta pantau pinjaman aktif.'}
          </p>
        </div>

        <Button onClick={openCreateModal} className="shrink-0">
          <Plus className="h-4 w-4" />
          {isAdminMode ? 'Tambah Akun Baru' : 'Daftarkan Siswa Baru'}
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {isAdminMode && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: 'ALL', label: 'Semua Akun' },
                    { key: 'PETUGAS', label: 'Petugas' },
                    { key: 'SISWA', label: 'Siswa' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setRoleFilter(tab.key);
                      if (tab.key === 'PETUGAS') setClassFilter('ALL');
                    }}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      roleFilter === tab.key
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {(!isAdminMode || roleFilter !== 'PETUGAS') && (
              <div className="w-full sm:w-52">
                <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                  <option value="ALL">Semua Kelas</option>
                  {classOptions.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, username, atau kelas (misal XI MIPA 1)..."
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Tabel Data */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Nama Lengkap</th>
                {isAdminMode && <th className="px-4 py-3">Peran</th>}
                <th className="px-4 py-3">Kelas</th>
                {!isAdminMode && <th className="px-4 py-3">Status Pinjaman</th>}
                <th className="px-4 py-3">Status Akun</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    Tidak ada data akun yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                        {u.username}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{u.fullName}</td>
                      {isAdminMode && (
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              u.role === 'ADMIN'
                                ? 'warning'
                                : u.role === 'PETUGAS'
                                  ? 'default'
                                  : 'secondary'
                            }
                          >
                            {u.role}
                          </Badge>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        {u.classLabel ? (
                          <div className="space-y-0.5">
                            <span className="font-medium text-slate-800">{u.classLabel}</span>
                            {u.entryYear && (
                              <p className="font-mono text-[11px] text-slate-400">
                                Angkatan {u.entryYear}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      {!isAdminMode && (
                        <td className="px-4 py-3">
                          {u.activeLoanCount > 0 ? (
                            <Badge variant="info">{u.activeLoanCount} Buku Aktif</Badge>
                          ) : (
                            <Badge variant="success">Bebas Pinjaman</Badge>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {u.role === 'SISWA' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void handleOpenCardPreview(u)}
                              title="Pratinjau & Cetak Kartu Anggota QR (CR80)"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              <span className="hidden xl:inline">Kartu QR</span>
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(u)}
                            disabled={u.role === 'ADMIN'}
                            title={u.role === 'ADMIN' ? 'Akun Admin utama' : 'Edit Profil'}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setResetTarget(u);
                              setNewPassword('');
                            }}
                            title="Reset Password"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span className="hidden xl:inline">Reset</span>
                          </Button>

                          {!isSelf && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isPending}
                              onClick={() => handleToggleActive(u)}
                              title={u.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                              className={
                                u.isActive
                                  ? 'text-rose-600 hover:bg-rose-50'
                                  : 'text-emerald-700 hover:bg-emerald-50'
                              }
                            >
                              {u.isActive ? (
                                <UserX className="h-4 w-4" />
                              ) : (
                                <UserCheck className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Tambah / Edit Akun */}
      <Dialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={
          editingUser
            ? 'Edit Profil Pengguna'
            : isAdminMode
              ? 'Tambah Akun Baru'
              : 'Daftarkan Siswa Baru'
        }
        description={
          editingUser
            ? 'Perbarui data identitas pengguna.'
            : 'Username harus unik; password awal otomatis disamakan dengan username.'
        }
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {isAdminMode && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">Peran Akun</label>
              <Select
                value={formRole}
                onChange={(e) => setFormRole(e.target.value as Role)}
                disabled={Boolean(editingUser)}
              >
                <option value="SISWA">Siswa</option>
                <option value="PETUGAS">Petugas</option>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Username / ID</label>
            <Input
              value={formUsername}
              onChange={(e) => setFormUsername(e.target.value)}
              required
              placeholder="Masukkan ID unik pengguna"
              className="font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Nama Lengkap</label>
            <Input
              value={formFullName}
              onChange={(e) => setFormFullName(e.target.value)}
              required
              placeholder="Contoh: Budi Santoso"
            />
          </div>

          {(isAdminMode ? formRole : 'SISWA') === 'SISWA' && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">Tahun Masuk</label>
                  <Input
                    type="number"
                    min={2015}
                    max={2050}
                    required
                    value={formEntryYear}
                    onChange={(e) => setFormEntryYear(e.target.value)}
                    className="font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">Jurusan</label>
                  <Select value={formMajor} onChange={(e) => setFormMajor(e.target.value)}>
                    {majors.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">Lokal Kelas</label>
                  <Select
                    value={formClassGroup}
                    onChange={(e) => setFormClassGroup(e.target.value)}
                  >
                    {classGroups.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Kelas otomatis saat ini (naik per Juli):</span>
                <Badge variant="default">{previewComputedClass ?? '-'}</Badge>
              </div>
            </div>
          )}

          {!editingUser && (
            <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
              <span>
                Password awal akun baru otomatis disamakan dengan <strong>Username</strong> yang
                dimasukkan.
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Menyimpan...' : editingUser ? 'Simpan Perubahan' : 'Buat Akun'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Reset Password */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => !open && setResetTarget(null)}
        title="Reset Password Pengguna"
        description={
          resetTarget
            ? `Atur password baru untuk ${resetTarget.fullName} (${resetTarget.username}).`
            : ''
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Password Baru</label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              autoFocus
              placeholder="Minimal 6 karakter"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setResetTarget(null)}>
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Memproses...' : 'Reset Password'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Pratinjau & Cetak Kartu Anggota QR */}
      <Dialog
        open={Boolean(cardPreview)}
        onOpenChange={(open) => !open && setCardPreview(null)}
        title="Kartu Anggota Perpustakaan (CR-001)"
        description="Pratinjau kartu digital dan ekspor PDF siap cetak ukuran standar CR80 (85,6mm × 53,98mm)."
        maxWidthClass="max-w-lg"
      >
        {cardPreview && (
          <DigitalMemberCard
            fullName={cardPreview.user.fullName}
            username={cardPreview.user.username}
            className={cardPreview.user.classLabel}
            isActive={cardPreview.user.isActive}
            qrDataUrl={cardPreview.qrDataUrl}
          />
        )}
      </Dialog>
    </div>
  );
}
