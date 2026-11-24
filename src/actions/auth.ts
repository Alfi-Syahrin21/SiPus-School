'use server';

import { AuthError } from 'next-auth';
import { signIn, signOut } from '@/lib/auth';
import { getHomePathByRole } from '@/auth.config';
import { prisma } from '@/lib/prisma';

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!username || !password) {
    return { error: 'Username (Admin / NIP / NIM) dan password wajib diisi.' };
  }

  // Cek status aktif lebih dulu agar pesan error lebih informatif
  const existingUser = await prisma.user.findUnique({
    where: { username },
    select: { role: true, isActive: true },
  });

  if (existingUser && !existingUser.isActive) {
    return { error: 'Akun Anda sedang dinonaktifkan. Hubungi Petugas atau Admin perpustakaan.' };
  }

  try {
    await signIn('credentials', {
      username,
      password,
      redirectTo: getHomePathByRole(existingUser?.role),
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
    // NextAuth redirect() melempar error internal Next.js — wajib diteruskan
    throw error;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: '/login' });
}

