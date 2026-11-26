import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig, getHomePathByRole } from '@/auth.config';

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const isLoggedIn = Boolean(session?.user);
  const role = session?.user?.role;
  const pathname = nextUrl.pathname;

  // Biarkan endpoint Auth.js & API route terautentikasi (validasi di handler) berjalan
  if (pathname.startsWith('/api/auth') || pathname.startsWith('/api/cards')) {
    return NextResponse.next();
  }

  // Halaman login: jika sudah login, arahkan ke beranda sesuai role
  if (pathname === '/login') {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL(getHomePathByRole(role), nextUrl));
    }
    return NextResponse.next();
  }

  // Root path: arahkan ke login atau beranda sesuai role
  if (pathname === '/') {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL(getHomePathByRole(role), nextUrl));
    }
    return NextResponse.redirect(new URL('/login', nextUrl));
  }

  // Rute terproteksi wajib login
  if (!isLoggedIn) {
    const loginUrl = new URL('/login', nextUrl);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // RBAC: /admin/* hanya untuk ADMIN
  if (pathname.startsWith('/admin') && role !== 'ADMIN') {
    return NextResponse.redirect(new URL(getHomePathByRole(role), nextUrl));
  }

  // RBAC: /petugas/* untuk PETUGAS dan ADMIN (Superuser Cadangan)
  if (pathname.startsWith('/petugas') && role !== 'PETUGAS' && role !== 'ADMIN') {
    return NextResponse.redirect(new URL(getHomePathByRole(role), nextUrl));
  }

  // RBAC: /siswa/* hanya untuk SISWA
  if (pathname.startsWith('/siswa') && role !== 'SISWA') {
    return NextResponse.redirect(new URL(getHomePathByRole(role), nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};

