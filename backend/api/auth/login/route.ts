import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/backend/lib/store';
import { findRole } from '@/shared/roles';
import { getAuthSecret, sessionCookie, signSession } from '@/backend/lib/session';

// Valid 60-char bcrypt hash used when email does not match so compare cost stays constant.
const DUMMY_BCRYPT_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * POST /api/auth/login — server-side credential verification.
 * Supports registered accounts (in-memory store) and one optional workspace
 * bootstrap account from server environment variables. Fails closed with 503
 * if AUTH_SECRET is not configured.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const roleInput = typeof body?.role === 'string' ? body.role : 'Bulk Cargo Buyer';
    const remember = Boolean(body?.remember);

    if (!email || !password) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Please enter email and password.' } },
        { status: 400 }
      );
    }

    const secret = getAuthSecret();
    if (!secret) {
      return NextResponse.json(
        {
          error: {
            code: 'AUTH_NOT_CONFIGURED',
            message: 'Server session secret is not configured in .env.local.',
          },
        },
        { status: 503 }
      );
    }

    const registered = db.users.get(email);
    const demoEmail = process.env.AUTH_DEMO_EMAIL?.trim().toLowerCase();
    const demoHash = process.env.AUTH_DEMO_PASSWORD_HASH?.trim();
    const isDemo = !registered && !!demoEmail && !!demoHash && email === demoEmail;

    if (!registered && !isDemo) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return NextResponse.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' } },
        { status: 401 }
      );
    }

    const hash = registered ? registered.passwordHash : demoHash!;
    const passwordMatches = await bcrypt.compare(password, hash);
    if (!passwordMatches) {
      return NextResponse.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' } },
        { status: 401 }
      );
    }

    const role = registered
      ? { label: registered.role, side: registered.side }
      : findRole(roleInput);
    const name = registered ? registered.name : process.env.AUTH_DEMO_NAME?.trim() || email.split('@')[0];
    const user = {
      id: registered?.id,
      email: registered ? registered.email : process.env.AUTH_DEMO_EMAIL!.trim(),
      name,
      role: role.label,
      side: role.side,
      org: registered?.org ?? 'Saarthi Labs Ltd.',
      loginAt: new Date().toISOString(),
      remember,
      provider: 'email' as const,
    };

    const token = await signSession(
      { id: user.id, email: user.email, name: user.name, role: user.role, side: user.side, org: user.org },
      remember
    );
    if (!token) {
      return NextResponse.json(
        { error: { code: 'AUTH_NOT_CONFIGURED', message: 'Server session secret is not configured in .env.local.' } },
        { status: 503 }
      );
    }

    const res = NextResponse.json({ user }, { status: 200 });
    res.cookies.set('saarthi_session', token, sessionCookie(token, remember));
    return res;
  } catch {
    return NextResponse.json(
      { error: { code: 'BAD_REQUEST', message: 'Invalid login request payload.' } },
      { status: 400 }
    );
  }
}
