import { NextRequest, NextResponse } from 'next/server';

/** GET /api/risk?destination=&vessel=&forecast_change=&volatility= — deterministic risk scoring. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const volatility = Math.abs(Number(sp.get('volatility') ?? 18.7));
  const change = Math.abs(Number(sp.get('forecast_change') ?? -5));
  const destination = sp.get('destination') ?? 'Paradip';
  const score = Math.round(Math.min(95, Math.max(10, 42 + volatility * 0.9 + change * 0.6 + (destination.toLowerCase().includes('haldia') ? 12 : 0))));
  const level = score >= 70 ? 'High' : score >= 45 ? 'Medium' : 'Low';
  return NextResponse.json({
    risk_score: score,
    risk_level: level,
    recommendation: score >= 60 ? 'WAIT' : 'BOOK',
    factors: [
      { name: 'Freight volatility', impact: Number(volatility.toFixed(1)) },
      { name: 'Port congestion', impact: destination.toLowerCase().includes('haldia') ? 14 : 6 },
      { name: 'Weather (Bay of Bengal)', impact: 9 },
    ],
    key_risk_factors: [`Freight volatility ${volatility}%`, `Forecast change ${change}%`, `${destination} congestion`],
    trend_6m: [58, 61, 64, 60, 62, score],
    advisories: [],
  });
}
