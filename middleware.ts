import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// Protect /dashboard/* when AUTH_SECRET is configured. Without a valid signed
// session cookie the visitor is sent back to /login.
export async function middleware(req: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length < 16) {
    // Auth is not configured yet: keep local development reachable.
    return NextResponse.next();
  }
  const token = req.cookies.get('saarthi_session')?.value;
  if (token) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret.trim()));
      // Signed-in visitors should not see the login page again.
      if (req.nextUrl.pathname === '/login') return NextResponse.redirect(new URL('/dashboard', req.url));
      return NextResponse.next();
    } catch { /* fall through to redirect */ }
  }
  if (req.nextUrl.pathname.startsWith('/dashboard')) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/dashboard', '/login'],
};
