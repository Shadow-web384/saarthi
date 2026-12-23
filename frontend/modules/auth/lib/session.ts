import { findRole, type RoleSide } from '@/shared/roles';

export type AuthProvider = 'email' | 'google' | 'linkedin' | 'phone';

export type FreightUser = {
  email: string;
  name: string;
  phone?: string;
  role: string;
  side: RoleSide;
  org: string;
  loginAt: string;
  token: string;
  remember: boolean;
  provider: AuthProvider;
};

export function buildUser(input: {
  provider: AuthProvider;
  role: string;
  email?: string;
  name?: string;
  phone?: string;
  remember?: boolean;
}): FreightUser {
  const role = findRole(input.role);
  const email = input.email || 'user@saarthi.com';
  return {
    email,
    name: input.name || email.split('@')[0],
    phone: input.phone,
    role: role.label,
    side: role.side,
    org: 'Saarthi Labs Ltd.',
    loginAt: new Date().toISOString(),
    token: `sess_${Date.now().toString(36)}`,
    remember: !!input.remember,
    provider: input.provider,
  };
}

export function saveUser(user: FreightUser) {
  localStorage.setItem('freightiq_user', JSON.stringify(user));
  localStorage.setItem('freightiq_remember', user.remember ? 'true' : 'false');
  if (user.remember) localStorage.setItem('freightiq_token', user.token);
  else localStorage.removeItem('freightiq_token');
}
