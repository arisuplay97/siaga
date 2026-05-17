import { NextResponse } from 'next/server';
import { withAuth } from 'next-auth/middleware';

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = (req.nextauth.token as any)?.role as string | undefined;
    if (!role) return NextResponse.redirect(new URL('/login', req.url));

    if (pathname.startsWith('/dashboard/direksi')) {
      if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'DIREKSI'].includes(role))
        return NextResponse.redirect(new URL('/dashboard', req.url));
    }
    if (pathname.startsWith('/dashboard/users') || pathname.startsWith('/dashboard/pengumuman')) {
      if (!['SUPER_ADMIN', 'ADMIN_PUSAT'].includes(role))
        return NextResponse.redirect(new URL('/dashboard', req.url));
    }
    if (pathname === '/dashboard' || pathname.startsWith('/dashboard/aduan')) {
      if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI'].includes(role))
        return NextResponse.redirect(new URL('/login', req.url));
    }
    if (pathname.startsWith('/dashboard/cabang')) {
      if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS'].includes(role))
        return NextResponse.redirect(new URL('/dashboard', req.url));
    }
    return NextResponse.next();
  },
  {
    callbacks: { authorized: ({ token }) => Boolean(token) },
    pages: { signIn: '/login' },
  },
);

export const config = {
  matcher: ['/dashboard/:path*'],
};
