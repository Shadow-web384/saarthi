import { errorResponse } from '@/backend/lib/store';

/** POST /api/auth/phone/verify — SMS provider is not configured. */
export async function POST() {
  return errorResponse('NOT_CONFIGURED', 'Phone OTP sign-in is not configured. Use email and password.', 501);
}
