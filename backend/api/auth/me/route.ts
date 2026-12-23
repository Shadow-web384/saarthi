import { NextRequest, NextResponse } from 'next/server';
import { readSession } from '@/backend/lib/session';
import { db } from '@/backend/lib/store';

/** GET /api/auth/me — return the signed-in user from the session cookie. */
export async function GET(req: NextRequest) {
  const session = await readSession(req);
  if (!session) return NextResponse.json({ user: null, plan: null });
  const stored = db.users.get(session.email.toLowerCase());
  return NextResponse.json({
    user: {
      email: session.email,
      name: session.name,
      role: session.role,
      side: session.side,
      org: session.org,
    },
    plan: stored?.plan ?? 'PROFESSIONAL',
  });
}
