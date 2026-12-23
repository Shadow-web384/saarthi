import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/backend/lib/store';

function compute(input: Record<string, number>) {
  const freight = input.freight_change ?? input.freight ?? 0;
  const fuel = input.fuel_change ?? input.fuel ?? 0;
  const congestion = input.congestion_change ?? input.congestion ?? 0;
  const quantity = Math.max(1000, input.quantity ?? 75000);
  const delay = input.delay ?? 0;

  const base_cost = quantity * 26.5;
  const delayCost = delay * 15000;
  const multiplier = 1 + freight / 100 + (fuel / 100) * 0.35 + (congestion / 100) * 0.12;
  const new_cost = Math.round(base_cost * multiplier + delayCost);
  return {
    base_cost,
    new_cost,
    cost_delta_percent: (((new_cost - base_cost) / base_cost) * 100).toFixed(1),
    delayCost,
    delayImpact: delay ? `+${delay} days adds demurrage` : 'No delay impact',
    delayDays: delay,
    risk_change: freight > 10 || congestion > 25 || delay > 5 ? 'High' : freight > 0 || congestion > 10 ? 'Medium' : 'Low',
    recommended_vessel: quantity <= 35000 ? 'Handysize' : quantity <= 60000 ? 'Supramax' : quantity <= 90000 ? 'Panamax' : 'Capesize',
    recommended_route: congestion > 15 ? 'Hay Point → Dhamra' : 'Hay Point → Paradip',
    recommended_action: freight < 0 ? 'WAIT' : 'BOOK NOW',
  };
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const num = (k: string) => Number(q.get(k) ?? 0);
  return NextResponse.json(compute({
    freight_change: num('freight_change'),
    fuel_change: num('fuel_change'),
    congestion_change: num('congestion_change'),
    quantity: num('quantity') || 75000,
    delay: num('delay'),
  }));
}

export async function POST(req: NextRequest) {
  try {
    return NextResponse.json(compute(await req.json()));
  } catch {
    return errorResponse('BAD_REQUEST', 'Invalid what-if payload.', 400);
  }
}
