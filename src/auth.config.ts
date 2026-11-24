import type { NextAuthConfig } from 'next-auth';
import type { Role } from '@prisma/client';

export function getHomePathByRole(role?: Role | string): string {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'PETUGAS':
      return '/petugas/dashboard';
    case 'SISWA':
      return '/siswa/katalog';
    default:
      return '/login';
  }
}

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 12, // 12 jam
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.fullName = user.fullName;
        token.role = user.role;
        token.className = user.className ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string;
        session.user.fullName = token.fullName as string;
        session.user.role = token.role as Role;
        session.user.className = (token.className as string | null) ?? null;
        session.user.name = token.fullName as string;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;

