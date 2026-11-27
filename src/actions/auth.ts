'use server';

import bcrypt from 'bcryptjs';
import { AuthError } from 'next-auth';
import { auth, signIn, signOut } from '@/lib/auth';
import { getHomePathByRole } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import type { ActionResult } from './users';

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const rawCallbackUrl = String(formData.get('callbackUrl') ?? '').trim();

  if (!username || !password) {
    return { error: 'Username dan password wajib diisi.' };
  }

  try {
    // Query di dalam try/catch agar kegagalan koneksi database tidak meledak menjadi Runtime Error Overlay
    const existingUser = await prisma.user.findUnique({
      where: { username },
      select: { role: true, isActive: true },
    });

    if (existingUser && !existingUser.isActive) {
      return {
        error: 'Akun Anda sedang dinonaktifkan. Hubungi Petugas atau Admin perpustakaan.',
      };
    }

    const safeCallback =
      rawCallbackUrl.startsWith('/') && !rawCallbackUrl.startsWith('//')
        ? rawCallbackUrl
        : undefined;

    await signIn('credentials', {
      username,
      password,
      redirectTo: safeCallback || getHomePathByRole(existingUser?.role),
    });

    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return { error: 'Username atau password tidak sesuai.' };
        default:
          return { error: 'Gagal melakukan proses masuk. Silakan coba lagi.' };
      }
    }

    // NextAuth redirect() melempar error internal NEXT_REDIRECT — wajib diteruskan
    if (
      error &&
      typeof error === 'object' &&
      'digest' in error &&
      typeof (error as { digest?: unknown }).digest === 'string' &&
      (error as { digest: string }).digest.startsWith('NEXT_REDIRECT')
    ) {
      throw error;
    }

    console.error('[loginAction] Database / server error:', error);
    return {
      error:
        'Tidak dapat terhubung ke server database. Periksa konfigurasi DATABASE_URL dan pastikan database aktif.',
    };
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: '/login' });
}

export async function changeOwnPasswordAction(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: 'Sesi tidak valid. Silakan login kembali.' };
  }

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

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !user.isActive) {
    return { ok: false, error: 'Akun tidak ditemukan atau tidak aktif.' };
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    return { ok: false, error: 'Password saat ini tidak sesuai.' };
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  await createAuditLog({
    actorId: user.id,
    action: 'CHANGE_OWN_PASSWORD',
    entityType: 'USER',
    entityId: user.id,
    details: { username: user.username, role: user.role },
  });

  return { ok: true, message: 'Password Anda berhasil diperbarui.' };
}
