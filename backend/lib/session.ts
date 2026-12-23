import { SignJWT, jwtVerify } from 'jose';
import type { NextRequest } from 'next/server';
import type { RoleSide } from '@/shared/roles';

export type SessionPayload = {
  id?: string;
  email: string;
  name: string;
  role: string;
  side: RoleSide;
  org: string;
};

export function getAuthSecret(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length < 16) return null;
  return new TextEncoder().encode(secret.trim());
}

export async function signSession(payload: SessionPayload, remember: boolean) {
  const secret = getAuthSecret();
  if (!secret) return null;
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(remember ? '30d' : '1d')
    .sign(secret);
}

export async function readSession(req: NextRequest): Promise<SessionPayload | null> {
  const token = req.cookies.get('saarthi_session')?.value;
  const secret = getAuthSecret();
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export function sessionCookie(token: string, remember: boolean) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
  };
}
