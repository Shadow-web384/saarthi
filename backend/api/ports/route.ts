import { NextResponse } from 'next/server';
import { EAST_COAST_PORTS } from '@/shared/constants/maritime';

export async function GET() {
  return NextResponse.json({ ports: EAST_COAST_PORTS });
}
