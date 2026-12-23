import { NextResponse } from 'next/server';

/** POST /api/auth/logout — clear the HTTP-only session cookie. */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set('saarthi_session', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
