import { Role } from '@prisma/client';
import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      username: string;
      fullName: string;
      role: Role;
      className: string | null;
    } & DefaultSession['user'];
  }

  interface User {
    id: string;
    username: string;
    fullName: string;
    role: Role;
    className: string | null;
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    id: string;
    username: string;
    fullName: string;
    role: Role;
    className: string | null;
  }
}

