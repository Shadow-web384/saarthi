import { NextRequest, NextResponse } from 'next/server';
import { EAST_COAST_PORTS, VESSEL_BASELINES } from '@/shared/constants/maritime';
import { errorResponse } from '@/backend/lib/store';

function bestPortFor(draft: number) {
  const fit = EAST_COAST_PORTS.filter((p) => p.draft >= draft && p.name !== 'Kolkata' && p.name !== 'Haldia');
  const pool = fit.length ? fit : EAST_COAST_PORTS;
  return pool.slice().sort((a, b) => b.draft - a.draft || a.congestion_days - b.congestion_days)[0];
}

/** POST /api/optimize — vessel/route feasibility from cargo + draft inputs. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const quantity = Math.max(1000, Number(body?.cargo_quantity ?? body?.quantity ?? 75000));
    const destinationRaw = String(body?.destination ?? 'Paradip, India');
    const destination = EAST_COAST_PORTS.find((p) => destinationRaw.includes(p.name)) ?? EAST_COAST_PORTS[0];
    const origin = String(body?.origin ?? 'Hay Point, Australia');
    const deadline = body?.timing_window ?? body?.deadline ?? new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    const requestedDraft = Number(body?.draft) || 0;

    const feasible_options = Object.entries(VESSEL_BASELINES).map(([cls, v]) => {
      const vesselDraft = Math.max(v.draft, cls === 'Capesize' ? 17.0 : v.draft);
      const direct = destination.draft >= vesselDraft && (requestedDraft === 0 || requestedDraft <= destination.draft);
      const alt = bestPortFor(vesselDraft);
      const distanceDays = cls === 'Capesize' ? 12.5 : cls === 'Panamax' ? 13 : cls === 'Supramax' ? 14 : 16;
      const transit_days = direct ? distanceDays : distanceDays + 1.5;
      const distance_nm = direct ? 5000 : 4950;
      const perTonBase = cls === 'Handysize' ? 34 : cls === 'Supramax' ? 24.5 : cls === 'Panamax' ? 26.5 : 28;
      const total_cost = Math.round(quantity * perTonBase);
      const fitsQty = v.dwt >= quantity * 0.9;
      return {
        vessel: { class: cls, dwt: v.dwt, draft: v.draft, loa: v.loa },
        direct_feasible: direct && fitsQty,
        best_chain: direct ? `Direct • ${destination.name} ${destination.draft}m OK` : `Lighterage via ${alt.name}`,
        distance_nm,
        transit_days,
        total_cost,
        per_ton: perTonBase,
        feasibility_reason: direct
          ? `Draft ${v.draft}m ≤ ${destination.draft}m, LOA ${v.loa}m, ${destination.berths} berths${fitsQty ? '' : ' • quantity above class DWT'}`
          : `Draft ${v.draft}m against ${destination.name} ${destination.draft}m — use ${alt.name}`,
      };
    });

    const ranked = feasible_options.slice().sort((a, b) => Number(b.direct_feasible) - Number(a.direct_feasible) || a.total_cost - b.total_cost);
    return NextResponse.json({
      feasible_options,
      best_option: ranked[0],
      origin_port: origin,
      destination_port: destination.name,
      deadline,
    });
  } catch {
    return errorResponse('BAD_REQUEST', 'Invalid optimization payload.', 400);
  }
}
