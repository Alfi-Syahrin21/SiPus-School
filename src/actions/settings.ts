'use server';

import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { getLibraryConfig } from '@/lib/system-config';
import type { ActionResult } from './users';

function normalizeCommaList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export async function updateSystemConfigsAction(formData: FormData): Promise<ActionResult> {
  const actor = await requireRole([Role.ADMIN]);

  const loanDurationDays = Number.parseInt(String(formData.get('loanDurationDays') ?? ''), 10);
  const extensionDays = Number.parseInt(String(formData.get('extensionDays') ?? ''), 10);
  const bookingExpiryHours = Number.parseInt(String(formData.get('bookingExpiryHours') ?? ''), 10);
  const maxActiveBookings = Number.parseInt(String(formData.get('maxActiveBookings') ?? ''), 10);
  const finePerDay = Number.parseInt(String(formData.get('finePerDay') ?? ''), 10);
  const maxFineAmount = Number.parseInt(String(formData.get('maxFineAmount') ?? ''), 10);
  const studentMajors = normalizeCommaList(String(formData.get('studentMajors') ?? ''));
  const studentClassGroups = normalizeCommaList(String(formData.get('studentClassGroups') ?? ''));

  if (Number.isNaN(loanDurationDays) || loanDurationDays < 1 || loanDurationDays > 90) {
    return { ok: false, error: 'Durasi pinjam default harus antara 1 sampai 90 hari.' };
  }
  if (Number.isNaN(extensionDays) || extensionDays < 1 || extensionDays > 30) {
    return { ok: false, error: 'Durasi perpanjangan harus antara 1 sampai 30 hari.' };
  }
  if (Number.isNaN(bookingExpiryHours) || bookingExpiryHours < 1 || bookingExpiryHours > 168) {
    return { ok: false, error: 'Batas waktu ambil booking harus antara 1 sampai 168 jam.' };
  }
  if (Number.isNaN(maxActiveBookings) || maxActiveBookings < 1 || maxActiveBookings > 10) {
    return { ok: false, error: 'Maksimal booking aktif per siswa harus antara 1 sampai 10.' };
  }
  if (Number.isNaN(finePerDay) || finePerDay < 0 || finePerDay > 100000) {
    return { ok: false, error: 'Tarif denda per hari harus antara Rp0 sampai Rp100.000.' };
  }
  if (Number.isNaN(maxFineAmount) || maxFineAmount < 0 || maxFineAmount > 10000000) {
    return { ok: false, error: 'Batas maksimal denda tidak valid.' };
  }
  if (studentMajors.length === 0) {
    return { ok: false, error: 'Daftar jurusan tidak boleh kosong (contoh: MIPA, IPS).' };
  }
  if (studentClassGroups.length === 0) {
    return { ok: false, error: 'Daftar lokal kelas tidak boleh kosong (contoh: 1, 2, 3).' };
  }

  const previous = await getLibraryConfig();

  const updates = [
    {
      key: 'loan_duration_days',
      value: String(loanDurationDays),
      description: 'Durasi standar peminjaman buku reguler (dalam hari)',
    },
    {
      key: 'extension_days',
      value: String(extensionDays),
      description: 'Tambahan hari untuk 1x perpanjangan peminjaman',
    },
    {
      key: 'booking_expiry_hours',
      value: String(bookingExpiryHours),
      description: 'Batas waktu pengambilan buku hasil reservasi/booking (dalam jam)',
    },
    {
      key: 'max_active_bookings',
      value: String(maxActiveBookings),
      description: 'Batas maksimal booking buku aktif bersamaan per siswa',
    },
    {
      key: 'fine_per_day',
      value: String(finePerDay),
      description: 'Tarif denda keterlambatan per hari (Rupiah)',
    },
    {
      key: 'max_fine_amount',
      value: String(maxFineAmount),
      description: 'Batas maksimal denda per item peminjaman (Rupiah)',
    },
    {
      key: 'student_majors',
      value: studentMajors.join(','),
      description: 'Daftar pilihan jurusan siswa (pisahkan dengan koma)',
    },
    {
      key: 'student_class_groups',
      value: studentClassGroups.join(','),
      description: 'Daftar pilihan lokal kelas siswa (pisahkan dengan koma)',
    },
  ];

  await prisma.$transaction(
    updates.map((u) =>
      prisma.systemConfig.upsert({
        where: { key: u.key },
        update: { value: u.value, description: u.description },
        create: u,
      })
    )
  );

  await createAuditLog({
    actorId: actor.id,
    action: 'UPDATE_CONFIG',
    entityType: 'CONFIG',
    entityId: 'system_configs',
    details: {
      before: { ...previous },
      after: {
        loanDurationDays,
        extensionDays,
        bookingExpiryHours,
        maxActiveBookings,
        finePerDay,
        maxFineAmount,
        studentMajors,
        studentClassGroups,
      },
    },
  });

  revalidatePath('/admin/settings');
  revalidatePath('/admin/users');
  revalidatePath('/petugas/anggota');
  revalidatePath('/petugas/sirkulasi');
  revalidatePath('/petugas/dashboard');
  revalidatePath('/siswa/katalog');
  revalidatePath('/siswa/pinjaman-saya');

  return { ok: true, message: 'Konfigurasi sistem berhasil disimpan.' };
}

export async function changeAdminPasswordAction(formData: FormData): Promise<ActionResult> {
  const actor = await requireRole([Role.ADMIN]);

  const currentPassword = String(formData.get('currentPassword') ?? '');
  const newPassword = String(formData.get('newPassword') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { ok: false, error: 'Semua kolom password wajib diisi.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'Password baru minimal 6 karakter.' };
  }
  if (newPassword !== confirmPassword) {
    return { ok: false, error: 'Konfirmasi password baru tidak cocok.' };
  }

  const user = await prisma.user.findUnique({ where: { id: actor.id } });
  if (!user) {
    return { ok: false, error: 'Akun tidak ditemukan.' };
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    return { ok: false, error: 'Password saat ini tidak sesuai.' };
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: actor.id },
    data: { passwordHash },
  });

  await createAuditLog({
    actorId: actor.id,
    action: 'CHANGE_OWN_PASSWORD',
    entityType: 'USER',
    entityId: actor.id,
    details: { username: actor.username },
  });

  return { ok: true, message: 'Password Admin berhasil diperbarui.' };
}
