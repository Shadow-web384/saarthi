import { NextRequest, NextResponse } from 'next/server';
import { db, errorResponse } from '@/backend/lib/store';

export async function GET(req: NextRequest) {
  const severity = req.nextUrl.searchParams.get('severity');
  const alerts = !severity || severity === 'all'
    ? db.alerts
    : db.alerts.filter((a) => a.severity.toLowerCase() === severity.toLowerCase());
  return NextResponse.json({ alerts });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const alert = db.alerts.find((a) => a.id === body?.id);
    if (!alert) return errorResponse('NOT_FOUND', 'Alert not found.', 404);
    if (body.read != null) alert.read = !!body.read;
    if (body.dismissed) db.alerts = db.alerts.filter((a) => a.id !== body.id);
    return NextResponse.json({ alert });
  } catch {
    return errorResponse('BAD_REQUEST', 'Invalid alert update.', 400);
  }
}
