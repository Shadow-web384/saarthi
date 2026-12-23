import { NextResponse } from 'next/server';

/** GET /api/explain/shap?route=&horizon= — deterministic feature importance fallback. */
export async function GET() {
  return NextResponse.json({
    feature_importance: [
      { feature: 'BDI index momentum', mean_abs_shap: 0.34 },
      { feature: 'Bunker fuel price', mean_abs_shap: 0.24 },
      { feature: 'Port congestion days', mean_abs_shap: 0.18 },
      { feature: 'Seasonal monsoon factor', mean_abs_shap: 0.13 },
      { feature: 'Cargo demand volume', mean_abs_shap: 0.11 },
    ],
    source: 'deterministic-fallback',
  });
}
