import { NextRequest, NextResponse } from 'next/server';
import { db, errorResponse } from '@/backend/lib/store';

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get('status');
  const contracts = status && status !== 'all' ? db.contracts.filter((c) => c.status.toLowerCase() === status.toLowerCase()) : db.contracts;
  return NextResponse.json({ contracts });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.route || !body?.vessel) return errorResponse('VALIDATION_ERROR', 'route and vessel are required.', 400);
    const contract = {
      id: `COA-2026-${String(db.contracts.length + 1).padStart(3, '0')}`,
      route: String(body.route),
      vessel: String(body.vessel),
      cargo: String(body.cargo ?? ''),
      usd: Number(body.usd) || 0,
      type: String(body.type ?? 'COA'),
      status: 'Ongoing',
      progress: 0,
      saving: String(body.saving ?? '12.0%'),
      start: new Date().toISOString().split('T')[0],
      end: String(body.end ?? '2026-12-31'),
    };
    db.contracts.unshift(contract);
    return NextResponse.json({ contract }, { status: 201 });
  } catch {
    return errorResponse('BAD_REQUEST', 'Invalid contract payload.', 400);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const contract = db.contracts.find((c) => c.id === body?.id);
    if (!contract) return errorResponse('NOT_FOUND', 'Contract not found.', 404);
    if (body.progress != null) {
      contract.progress = Number(body.progress);
      contract.status = contract.progress === 100 ? 'Completed' : contract.progress > 0 ? 'Ongoing' : 'Pending';
    }
    return NextResponse.json({ contract });
  } catch {
    return errorResponse('BAD_REQUEST', 'Invalid contract update.', 400);
  }
}
