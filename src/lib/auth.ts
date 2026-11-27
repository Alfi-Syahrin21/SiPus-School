import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { redirect } from 'next/navigation';
import { authConfig, getHomePathByRole } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { computeStudentClassLabel } from '@/lib/class-level';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username / NIP / NIM', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const rawUsername = credentials?.username;
        const rawPassword = credentials?.password;

        if (typeof rawUsername !== 'string' || typeof rawPassword !== 'string') {
          return null;
        }

        const username = rawUsername.trim();
        if (!username || !rawPassword) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { username },
        });

        if (!user || !user.isActive) {
          return null;
        }

        const passwordMatch = await bcrypt.compare(rawPassword, user.passwordHash);
        if (!passwordMatch) {
          return null;
        }

        await createAuditLog({
          actorId: user.id,
          action: 'LOGIN',
          entityType: 'USER',
          entityId: user.id,
          details: { username: user.username, role: user.role },
        });

        return {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          className:
            user.role === Role.SISWA
              ? computeStudentClassLabel({
                  entryYear: user.entryYear,
                  major: user.major,
                  classGroup: user.classGroup,
                  className: user.className,
                })
              : null,
          name: user.fullName,
        };
      },
    }),
  ],
});

/**
 * Helper RBAC untuk Server Components & Server Actions.
 * Memastikan user login dan memiliki salah satu role yang diizinkan.
 */
export async function requireRole(allowedRoles: Role[]) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }
  if (!allowedRoles.includes(session.user.role)) {
    redirect(getHomePathByRole(session.user.role));
  }
  return session.user;
}

