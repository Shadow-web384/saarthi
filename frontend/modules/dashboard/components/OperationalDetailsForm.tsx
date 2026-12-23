'use client';
import { useEffect, useMemo, useState } from 'react';
import { EAST_COAST_PORTS, HAY_POINT } from '@/frontend/modules/dashboard/components/RouteMap';
import PortCongestionBadge from './PortCongestionBadge';

/**
 * OperationalDetailsForm — enforced cargo details flow.
 * Commodity type, quantity, origin, discharge, draft, bunker price,
 * road distance and vessel baseline must be entered first (interconnected),
 * plus optional preferred port/vessel which are DESIGNATED as
 * "Preferred but not optimal" or BLOCKED as non-applicable (draft/berth fit).
 * Persisted in localStorage `freightiq_operational_details`.
 */

export const VESSEL_BASELINES: Record<string, { draft: number; dwt: number; loa: number; label: string }> = {
  Handysize:  { draft: 10.5, dwt: 32000,  loa: 190, label: 'Handysize 32k' },
  Supramax:   { draft: 12.8, dwt: 58000,  loa: 190, label: 'Supramax 58k' },
  Panamax:    { draft: 14.0, dwt: 80000,  loa: 225, label: 'Panamax 80k' },
  Capesize:   { draft: 17.0, dwt: 180000, loa: 290, label: 'Capesize 180k' },
};

export interface OpDetails {
  commodityType: string;
  quantity: number;
  origin: string;
  discharge: string;
  draft: number;
  bunkerPrice: number;
  roadDistance: number;
  vesselBaseline: string;
  preferredPort: string;
  preferredVessel: string;
  deadline: string;
  evaluatedAt?: number;
}

export type Verdict =
  | { status: 'OPTIMAL'; title: string; detail: string }
  | { status: 'PREFERRED_NOT_OPTIMAL'; title: string; detail: string; optimalPort?: string }
  | { status: 'BLOCKED'; title: string; detail: string }
  | null;

export function evaluateOperationalDetails(d: OpDetails): { dischargeVerdict: Verdict; preferredVerdict: Verdict; suggestedBaseline: string } {
  // accepts both the raw key ('Capesize') and the full label ('Capesize 180k DWT')
  const vesselKey = VESSEL_BASELINES[d.vesselBaseline]
    ? d.vesselBaseline
    : Object.keys(VESSEL_BASELINES).find(k => (d.vesselBaseline || '').includes(k));
  const vessel = VESSEL_BASELINES[vesselKey || 'Panamax'];
  const suggestedBaseline = Object.keys(VESSEL_BASELINES).find(k => VESSEL_BASELINES[k].dwt >= d.quantity) || 'Capesize';

  // Discharge port applicability
  const dischargePort = EAST_COAST_PORTS.find(p => d.discharge.includes(p.name));
  let dischargeVerdict: Verdict = null;
  if (dischargePort) {
    if (dischargePort.draft < vessel.draft) {
      dischargeVerdict = {
        status: 'BLOCKED',
        title: `BLOCKED • ${dischargePort.name} cannot handle ${vessel.label}`,
        detail: `${dischargePort.name} draft ${dischargePort.draft}m < vessel draft ${vessel.draft}m — non-applicable, suggested but blocked. Use ${bestPortFor(vessel.draft).name}.`,
      };
    } else if (dischargePort.congestion_days >= 2) {
      const best = bestPortFor(vessel.draft);
      dischargeVerdict = {
        status: 'PREFERRED_NOT_OPTIMAL',
        title: `PREFERRED BUT NOT OPTIMAL • ${dischargePort.name}`,
        detail: `Applies (draft OK) but ${dischargePort.congestion_days}d congestion. ${best.name} is optimal for this cargo — your choice marked as Preferred but not Optimal.`,
        optimalPort: best.name,
      };
    } else {
      dischargeVerdict = { status: 'OPTIMAL', title: `APPLICABLE & OPTIMAL • ${dischargePort.name}`, detail: `Draft ${dischargePort.draft}m ≥ ${vessel.draft}m, congestion ${dischargePort.congestion_days}d, ${dischargePort.berths} berths — fits this cargo.` };
    }
  }

  // Preferred port applicability
  let preferredVerdict: Verdict = null;
  if (d.preferredPort) {
    const pp = EAST_COAST_PORTS.find(p => d.preferredPort.includes(p.name));
    if (pp) {
      if (pp.draft < vessel.draft) {
        preferredVerdict = {
          status: 'BLOCKED',
          title: `BLOCKED • ${pp.name} ${pp.draft}m cannot handle ${vessel.label} ${vessel.draft}m`,
          detail: 'Non-applicable, suggested but blocked — draft too shallow, berth fit no.',
        };
      } else {
        const best = bestPortFor(vessel.draft);
        if (best.name !== pp.name || pp.congestion_days >= 1.8) {
          preferredVerdict = {
            status: 'PREFERRED_NOT_OPTIMAL',
            title: `PREFERRED BUT NOT OPTIMAL • ${pp.name}`,
            detail: `You suggested ${pp.name}, but ${best.name} is optimal for this cargo (draft ${best.draft}m, congestion ${best.congestion_days}d) — your suggestion marked as Preferred but not Optimal.`,
            optimalPort: best.name,
          };
        } else {
          preferredVerdict = { status: 'OPTIMAL', title: `APPLICABLE & OPTIMAL • ${pp.name}`, detail: 'Your preferred port is the optimal choice for this cargo.' };
        }
      }
    }
  }

  return { dischargeVerdict, preferredVerdict, suggestedBaseline };
}

function bestPortFor(vesselDraft: number) {
  const fit = EAST_COAST_PORTS.filter(p => p.draft >= vesselDraft);
  const pool = fit.length ? fit : EAST_COAST_PORTS;
  return pool.slice().sort((a, b) => b.draft - a.draft || a.congestion_days - b.congestion_days)[0];
}

const ORIGINS = ['Hay Point, Australia', 'Richards Bay, South Africa', 'Vancouver, Canada'];
const COMMODITIES = ['Coking Coal', 'Thermal Coal', 'Iron Ore', 'Bauxite', 'Fertilizer', 'POL'];

export default function OperationalDetailsForm({ onAnalyze, analyzeLabel, compact = false }: {
  onAnalyze?: (d: OpDetails) => void;
  analyzeLabel?: string;
  compact?: boolean;
}) {
  const [d, setD] = useState<OpDetails>({
    commodityType: 'Coking Coal',
    quantity: 75000,
    origin: 'Hay Point, Australia',
    discharge: 'Paradip, India • 17.5m draft • Odisha',
    draft: 14,
    bunkerPrice: 612,
    roadDistance: 18,
    vesselBaseline: 'Panamax',
    preferredPort: '',
    preferredVessel: '',
    deadline: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
  });
  const [verdicts, setVerdicts] = useState<ReturnType<typeof evaluateOperationalDetails> | null>(null);

  // Restore persisted details
  useEffect(() => {
    try {
      const saved = localStorage.getItem('freightiq_operational_details');
      if (saved) {
        const p = JSON.parse(saved);
        if (p && p.vesselBaseline) setD(prev => ({ ...prev, ...p }));
      }
    } catch {}
  }, []);

  const set = (patch: Partial<OpDetails>) => {
    const next = { ...d, ...patch };
    setD(next);
    setVerdicts(null); // re-evaluate on change
    try { localStorage.setItem('freightiq_operational_details', JSON.stringify(next)); } catch {}
  };

  const vessel = VESSEL_BASELINES[d.vesselBaseline] || VESSEL_BASELINES.Panamax;
  const baselineMismatch = useMemo(() => {
    const suggested = Object.keys(VESSEL_BASELINES).find(k => VESSEL_BASELINES[k].dwt >= d.quantity) || 'Capesize';
    return suggested !== d.vesselBaseline;
  }, [d.quantity, d.vesselBaseline]);

  const check = () => {
    const v = evaluateOperationalDetails(d);
    setVerdicts(v);
    try { localStorage.setItem('freightiq_operational_details', JSON.stringify({ ...d, evaluatedAt: Date.now() })); } catch {}
  };

  const analyze = () => {
    check();
    onAnalyze?.(d);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', marginTop: 6, background: 'white', border: '1px solid #e2e8f0',
    borderRadius: 10, padding: '11px 12px', color: '#0f172a', fontSize: 13, outline: 'none', minWidth: 0,
  };
  const fieldStyle: React.CSSProperties = { minWidth: 0 };
  const labelStyle: React.CSSProperties = { fontSize: 10, fontWeight: 700, color: '#475569', letterSpacing: '0.04em' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Interconnected cargo details — must be entered first */}
      <div style={{ display: 'grid', gridTemplateColumns: compact ? 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))' : 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 12 }}>
        <div style={fieldStyle}>
          <label style={labelStyle}>COMMODITY TYPE *</label>
          <select style={inputStyle} value={d.commodityType} onChange={e => set({ commodityType: e.target.value })}>
            {COMMODITIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>QUANTITY (MT) *</label>
          <input type="number" style={inputStyle} value={d.quantity} onChange={e => set({ quantity: parseInt(e.target.value) || 0 })} />
          <div style={{ fontSize: 9, color: baselineMismatch ? '#d97706' : '#16a34a', marginTop: 4, fontWeight: 700 }}>
            {baselineMismatch ? `⚠ ${d.quantity.toLocaleString()} MT → suggested ${Object.keys(VESSEL_BASELINES).find(k => VESSEL_BASELINES[k].dwt >= d.quantity)}` : `✓ ${vessel.label} fits`}
          </div>
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>VESSEL BASELINE *</label>
          <select style={inputStyle} value={d.vesselBaseline} onChange={e => set({ vesselBaseline: e.target.value, draft: VESSEL_BASELINES[e.target.value].draft })}>
            {Object.entries(VESSEL_BASELINES).map(([k, v]) => <option key={k} value={k}>{v.label} • draft {v.draft}m</option>)}
          </select>
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>ORIGIN (LOAD) *</label>
          <select style={inputStyle} value={d.origin} onChange={e => set({ origin: e.target.value })}>
            {ORIGINS.map(o => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>DISCHARGE (INDIAN EAST COAST) *</label>
          <select style={inputStyle} value={d.discharge} onChange={e => set({ discharge: e.target.value })}>
            {EAST_COAST_PORTS.map(p => <option key={p.name} value={`${p.name}, India • ${p.draft}m draft • ${p.state}`}>{p.name}, India • {p.draft}m draft • {p.state}</option>)}
          </select>
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>VESSEL DRAFT (M) *</label>
          <input type="number" step="0.1" style={inputStyle} value={d.draft} onChange={e => set({ draft: parseFloat(e.target.value) || 0 })} />
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>BUNKER PRICE ($/MT VLSFO) *</label>
          <input type="number" style={inputStyle} value={d.bunkerPrice} onChange={e => set({ bunkerPrice: parseInt(e.target.value) || 0 })} />
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>ROAD DISTANCE (KM) *</label>
          <input type="number" style={inputStyle} value={d.roadDistance} onChange={e => set({ roadDistance: parseInt(e.target.value) || 0 })} />
        </div>
        <div style={fieldStyle}>
          <label style={labelStyle}>DELIVERY DEADLINE</label>
          <input type="date" style={inputStyle} value={d.deadline} onChange={e => set({ deadline: e.target.value })} />
        </div>
      </div>

      {/* Preferences — may or may not be optimal */}
      <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 12, padding: 12 }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: '#334155', letterSpacing: '0.05em', marginBottom: 10 }}>
          ⚓ YOUR PREFERENCES — DESIGNATED APPLICABLE / PREFERRED-BUT-NOT-OPTIMAL / BLOCKED
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>PREFERRED PORT (OPTIONAL)</label>
            <select style={inputStyle} value={d.preferredPort} onChange={e => set({ preferredPort: e.target.value })}>
              <option value="">— No preference —</option>
              {EAST_COAST_PORTS.map(p => <option key={p.name} value={p.name}>{p.name} • {p.draft}m draft • {p.congestion_days}d congestion</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>PREFERRED VESSEL (OPTIONAL)</label>
            <select style={inputStyle} value={d.preferredVessel} onChange={e => set({ preferredVessel: e.target.value })}>
              <option value="">— No preference —</option>
              {Object.entries(VESSEL_BASELINES).map(([k, v]) => <option key={k} value={k}>{v.label} • draft {v.draft}m</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Verdicts */}
      {verdicts && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {verdicts.dischargeVerdict && <VerdictCard v={verdicts.dischargeVerdict} />}
          {verdicts.preferredVerdict && <VerdictCard v={verdicts.preferredVerdict} />}
        </div>
      )}

      {/* Discharge port congestion at a glance */}
      {(() => {
        const p = EAST_COAST_PORTS.find(x => d.discharge.includes(x.name));
        return p ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Discharge congestion:</span>
            <PortCongestionBadge level={p.status} days={p.congestion_days} />
            <span style={{ fontSize: 10, color: '#64748b' }}>Draft {p.draft}m • {p.berths} berths • {p.waiting_hours}h waiting</span>
          </div>
        ) : null;
      })()}

      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={check} style={{ flex: 1, background: 'white', border: '1px solid #0e7490', color: '#0e7490', borderRadius: 10, padding: '12px 16px', fontWeight: 700, fontSize: 12 }}>
          Check Applicability
        </button>
        {onAnalyze && (
          <button onClick={analyze} style={{ flex: 2, background: '#0e7490', color: 'white', border: 'none', borderRadius: 10, padding: '12px 16px', fontWeight: 700, fontSize: 13 }}>
            {analyzeLabel || 'Analyze • Indian Port Constraints →'}
          </button>
        )}
      </div>
    </div>
  );
}

function VerdictCard({ v }: { v: NonNullable<ReturnType<typeof evaluateOperationalDetails>['dischargeVerdict']> }) {
  const c = v.status === 'BLOCKED'
    ? { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', icon: '⛔' }
    : v.status === 'PREFERRED_NOT_OPTIMAL'
      ? { bg: '#fffbeb', border: '#fde68a', color: '#92400e', icon: '⚠️' }
      : { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534', icon: '✅' };
  return (
    <div style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12, padding: '10px 14px' }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: c.color }}>{c.icon} {v.title}</div>
      <div style={{ fontSize: 11, color: '#475569', marginTop: 3 }}>{v.detail}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { EAST_COAST_PORTS, VESSEL_BASELINES } from '@/shared/constants/maritime';
// <input type="number" min={1000} style={inputStyle} value={d.quantity} onChange={e => set({ quantity: parseInt(e.target.value) || 0 })} onBlur={e => set({ quantity: Math.max(1000, parseInt(e.target.value) || 0) })} />
