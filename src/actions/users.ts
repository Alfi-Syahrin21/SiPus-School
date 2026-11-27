'use server';

import bcrypt from 'bcryptjs';
import { Prisma, Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { computeStudentClassLabel } from '@/lib/class-level';

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  message?: string;
  data?: T;
}

function parseUserForm(formData: FormData) {
  const username = String(formData.get('username') ?? '').trim();
  const fullName = String(formData.get('fullName') ?? '').trim();
  const roleRaw = String(formData.get('role') ?? 'SISWA').trim();
  const entryYearRaw = String(formData.get('entryYear') ?? '').trim();
  const entryYear = entryYearRaw ? Number.parseInt(entryYearRaw, 10) : null;
  const major = String(formData.get('major') ?? '').trim() || null;
  const classGroup = String(formData.get('classGroup') ?? '').trim() || null;

  return {
    username,
    fullName,
    role: roleRaw as Role,
    entryYear: entryYear && !Number.isNaN(entryYear) ? entryYear : null,
    major,
    classGroup,
  };
}

function revalidateUserPaths() {
  revalidatePath('/admin/users');
  revalidatePath('/admin/dashboard');
  revalidatePath('/petugas/anggota');
}

export async function createUserAction(formData: FormData): Promise<ActionResult> {
  const actor = await requireRole([Role.ADMIN, Role.PETUGAS]);
  const { username, fullName, role, entryYear, major, classGroup } = parseUserForm(formData);

  // Petugas hanya boleh mendaftarkan akun SISWA
  const targetRole: Role = actor.role === Role.PETUGAS ? Role.SISWA : role;
  if (targetRole !== Role.PETUGAS && targetRole !== Role.SISWA) {
    return { ok: false, error: 'Peran pengguna tidak valid.' };
  }

  if (!username || username.length < 3) {
    return { ok: false, error: 'Username minimal 3 karakter.' };
  }
  if (!fullName || fullName.length < 2) {
    return { ok: false, error: 'Nama lengkap wajib diisi.' };
  }
  if (targetRole === Role.SISWA) {
    if (!entryYear || entryYear < 2010 || entryYear > 2050) {
      return { ok: false, error: 'Tahun masuk siswa wajib diisi dengan tahun yang valid.' };
    }
    if (!major || !classGroup) {
      return { ok: false, error: 'Jurusan dan lokal kelas wajib dipilih untuk akun Siswa.' };
    }
  }

  // Password default akun baru disamakan dengan username
  const passwordHash = await bcrypt.hash(username, 10);
  const computedClass =
    targetRole === Role.SISWA
      ? computeStudentClassLabel({ entryYear, major, classGroup })
      : null;

  try {
    const created = await prisma.user.create({
      data: {
        username,
        fullName,
        role: targetRole,
        entryYear: targetRole === Role.SISWA ? entryYear : null,
        major: targetRole === Role.SISWA ? major : null,
        classGroup: targetRole === Role.SISWA ? classGroup : null,
        className: computedClass,
        passwordHash,
      },
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'CREATE_USER',
      entityType: 'USER',
      entityId: created.id,
      details: {
        username: created.username,
        role: created.role,
        fullName: created.fullName,
        classLabel: computedClass,
      },
    });

    revalidateUserPaths();
    return {
      ok: true,
      message: `Akun ${created.fullName} (${created.username}) berhasil dibuat. Password awal sama dengan username.`,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, error: `Username "${username}" sudah terdaftar.` };
    }
    return { ok: false, error: 'Gagal membuat akun pengguna.' };
  }
}

export async function updateUserAction(formData: FormData): Promise<ActionResult> {
  const actor = await requireRole([Role.ADMIN, Role.PETUGAS]);
  const userId = String(formData.get('id') ?? '').trim();
  const { username, fullName, role, entryYear, major, classGroup } = parseUserForm(formData);

  if (!userId) {
    return { ok: false, error: 'ID pengguna tidak ditemukan.' };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return { ok: false, error: 'Akun tidak ditemukan.' };
  }

  if (actor.role === Role.PETUGAS && target.role !== Role.SISWA) {
    return { ok: false, error: 'Petugas hanya diperbolehkan mengubah akun Siswa.' };
  }

  if (!username || username.length < 3) {
    return { ok: false, error: 'Username minimal 3 karakter.' };
  }
  if (!fullName || fullName.length < 2) {
    return { ok: false, error: 'Nama lengkap wajib diisi.' };
  }

  const nextRole: Role =
    actor.role === Role.ADMIN &&
    target.role !== Role.ADMIN &&
    (role === Role.PETUGAS || role === Role.SISWA)
      ? role
      : target.role;

  if (nextRole === Role.SISWA) {
    if (!entryYear || entryYear < 2010 || entryYear > 2050) {
      return { ok: false, error: 'Tahun masuk siswa wajib diisi dengan tahun yang valid.' };
    }
    if (!major || !classGroup) {
      return { ok: false, error: 'Jurusan dan lokal kelas wajib dipilih untuk akun Siswa.' };
    }
  }

  const computedClass =
    nextRole === Role.SISWA
      ? computeStudentClassLabel({ entryYear, major, classGroup })
      : null;

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        username,
        fullName,
        role: nextRole,
        entryYear: nextRole === Role.SISWA ? entryYear : null,
        major: nextRole === Role.SISWA ? major : null,
        classGroup: nextRole === Role.SISWA ? classGroup : null,
        className: computedClass,
      },
    });

    await createAuditLog({
      actorId: actor.id,
      action: 'UPDATE_USER',
      entityType: 'USER',
      entityId: updated.id,
      details: {
        before: {
          username: target.username,
          fullName: target.fullName,
          role: target.role,
          className: target.className,
        },
        after: {
          username: updated.username,
          fullName: updated.fullName,
          role: updated.role,
          className: computedClass,
        },
      },
    });

    revalidateUserPaths();
    return { ok: true, message: `Data ${updated.fullName} berhasil diperbarui.` };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, error: `Username "${username}" sudah digunakan akun lain.` };
    }
    return { ok: false, error: 'Gagal memperbarui akun.' };
  }
}

export async function toggleUserActiveAction(userId: string): Promise<ActionResult> {
  const actor = await requireRole([Role.ADMIN, Role.PETUGAS]);

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return { ok: false, error: 'Akun tidak ditemukan.' };
  }

  if (target.id === actor.id) {
    return { ok: false, error: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' };
  }

  if (actor.role === Role.PETUGAS && target.role !== Role.SISWA) {
    return { ok: false, error: 'Petugas hanya dapat mengubah status akun Siswa.' };
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive: !target.isActive },
  });

  await createAuditLog({
    actorId: actor.id,
    action: 'TOGGLE_USER_STATUS',
    entityType: 'USER',
    entityId: updated.id,
    details: { username: updated.username, isActive: updated.isActive },
  });

  revalidateUserPaths();
  return {
    ok: true,
    message: `Akun ${updated.fullName} kini ${updated.isActive ? 'Aktif' : 'Nonaktif'}.`,
  };
}

export async function resetUserPasswordAction(
  userId: string,
  newPassword: string
): Promise<ActionResult> {
  const actor = await requireRole([Role.ADMIN, Role.PETUGAS]);

  if (!newPassword || newPassword.length < 6) {
    return { ok: false, error: 'Password baru minimal 6 karakter.' };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return { ok: false, error: 'Akun tidak ditemukan.' };
  }

  if (actor.role === Role.PETUGAS && target.role !== Role.SISWA) {
    return { ok: false, error: 'Petugas hanya dapat mereset password akun Siswa.' };
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await createAuditLog({
    actorId: actor.id,
    action: 'RESET_PASSWORD',
    entityType: 'USER',
    entityId: target.id,
    details: { username: target.username, role: target.role },
  });

  revalidateUserPaths();
  return { ok: true, message: `Password untuk ${target.fullName} berhasil direset.` };
}
