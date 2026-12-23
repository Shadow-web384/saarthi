import { NextRequest, NextResponse } from 'next/server';

/** GET /api/forecast?horizon=7|30|90|180 — deterministic market forecast fallback. */
export async function GET(req: NextRequest) {
  const horizon = Number(req.nextUrl.searchParams.get('horizon') ?? 90);
  const current = 1266.4;
  const decay = horizon >= 180 ? 0.82 : horizon >= 90 ? 0.86 : horizon >= 30 ? 0.92 : 0.97;
  const forecast = Number((current * decay).toFixed(2));
  return NextResponse.json({
    current_value: current,
    forecast_value: forecast,
    change_percent: Number((((forecast - current) / current) * 100).toFixed(1)),
    quantile: { lower: Number((forecast * 0.88).toFixed(2)), expected: forecast, higher: Number((forecast * 1.14).toFixed(2)) },
    forecasts: {
      '7D': { lower: 1220, expected: 1232, higher: 1255 },
      '30D': { lower: 1150, expected: 1190, higher: 1245 },
      '90D': { lower: 1080, expected: 1140, higher: 1225 },
      '180D': { lower: 1020, expected: 1100, higher: 1210 },
    },
    source: 'deterministic-fallback',
    captured_at: new Date().toISOString(),
  });
}
