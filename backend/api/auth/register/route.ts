import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db, errorResponse, type StoredUser } from '@/backend/lib/store';
import { sessionCookie, signSession } from '@/backend/lib/session';
import { findRole } from '@/shared/roles';

/** POST /api/auth/register — create a server-side account and signed-in session. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const roleInput = typeof body?.role === 'string' ? body.role : 'Bulk Cargo Buyer';

    if (!name || !email || !email.includes('@') || password.length < 6) {
      return errorResponse('VALIDATION_ERROR', 'Enter a name, a valid email and a password of at least 6 characters.', 400);
    }
    if (db.users.has(email)) {
      return errorResponse('EMAIL_IN_USE', 'An account with this email already exists.', 409);
    }
    const token = await signSession({ email, name, role: findRole(roleInput).label, side: findRole(roleInput).side, org: 'Saarthi Labs Ltd.' }, true);
    if (!token) {
      return errorResponse('AUTH_NOT_CONFIGURED', 'AUTH_SECRET is not configured in .env.local.', 503);
    }
    const role = findRole(roleInput);
    const user: StoredUser = {
      id: `u_${Date.now().toString(36)}`,
      email,
      name,
      passwordHash: await bcrypt.hash(password, 10),
      role: role.label,
      side: role.side,
      org: 'Saarthi Labs Ltd.',
      plan: 'PROFESSIONAL',
      createdAt: new Date().toISOString(),
    };
    db.users.set(email, user);

    const res = NextResponse.json(
      { user: { email: user.email, name: user.name, role: user.role, side: user.side, org: user.org, loginAt: user.createdAt, remember: true, provider: 'email' } },
      { status: 201 }
    );
    res.cookies.set('saarthi_session', token, sessionCookie(token, true));
    return res;
  } catch {
    return errorResponse('BAD_REQUEST', 'Invalid registration payload.', 400);
  }
}
