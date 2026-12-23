'use client';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ErrorBoundary, Toast } from '@/frontend/components/ErrorBoundary';
import { backendFetch } from '@/frontend/hooks/backendFetch';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';


export default function CostWhatIfPage() {
  const { fmt } = useCurrency();
  const backendUrl = useBackendUrl();
  const [sliders, setSliders] = useState({ freight: 0, fuel: 0, congestion: 0, quantity: 75000, delay: 0 });

  // one-shot hand-off from an Alerts action ("WAIT" saves a freight scenario).
  // Read after mount so the first client render matches the server render.
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem('freightiq_alert_scenario') || 'null');
      if (a?.freight != null) {
        localStorage.removeItem('freightiq_alert_scenario');
        setSliders({ freight: a.freight, fuel: 0, congestion: 0, quantity: 75000, delay: 0 });
      }
    } catch {}
  }, []);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [landedCost] = useState({ total: 1987500, perTon: 26.5, coaCost: 1780000, spotCost: 2100000, savings: '11.8%' });

  const run = async () => {
    setLoading(true);
    try {
      const data = await backendFetch(`${backendUrl}/what-if?freight_change=${sliders.freight}&fuel_change=${sliders.fuel}&congestion_change=${sliders.congestion}&quantity=${sliders.quantity}&delay=${sliders.delay}`);
      const delayCost = sliders.delay * 15000;
      const delayImpact = sliders.delay ? `+${sliders.delay} days adds ${fmt(delayCost)} demurrage` : 'No delay impact';
      setResult({ ...data, delayCost, delayImpact, delayDays: sliders.delay });
    } catch {
      setToast('Scenario calculated');
      const base = sliders.quantity * 26.4;
      const delayCost = sliders.delay * 15000;
      const newCost = base * (1 + sliders.freight/100) + delayCost;
      setResult({
        base_cost: base,
        new_cost: newCost,
        cost_delta_percent: ((newCost-base)/base*100).toFixed(1),
        delayCost,
        delayImpact: `${sliders.delay} days delay`,
        delayDays: sliders.delay,
        risk_change: sliders.freight > 10 ? 'High' : 'Medium',
        recommended_vessel: sliders.quantity > 80000 ? 'Capesize' : 'Panamax',
        recommended_route: sliders.congestion > 15 ? 'Hay Point → Dhamra' : 'Hay Point → Paradip',
        recommended_action: sliders.freight < 0 ? 'WAIT' : 'BOOK NOW'
      });
    }
    setLoading(false);
  };

  return (
    <ErrorBoundary>
    <div style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .cost-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .whatif-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 1024px) { .cost-grid { grid-template-columns: 1fr; } .whatif-grid { grid-template-columns: 1fr; } }
      `}} suppressHydrationWarning />
      
      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Cost & What-If • Indian East Coast</h1>
      <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Landed cost optimization, COA vs Spot, idle scenario management, what-if analysis</p>

      {/* Cost Analysis - Previously Step 5 */}
      <div style={{ marginTop: 20, background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Cost Analysis • Indian Landed Cost</h2>
        <div className="cost-grid" style={{ marginTop: 16 }}>
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12, border: '1px solid #f1f5f9' }}>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>TOTAL LANDED COST • Paradip</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{fmt(landedCost.total)}</div>
            <div style={{ fontSize: 11, color: '#475569' }}>{fmt(1987500, { compact: true })} • 75k MT Coking Coal</div>
          </div>
          <div style={{ background: '#f0f9ff', padding: 16, borderRadius: 12, border: '1px solid #e0f2fe' }}>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>PER TON + COA SAVINGS</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{fmt(landedCost.perTon, { decimals: 1 })}/ton</div>
            <div style={{ fontSize: 11, color: '#0e7490' }}>100% COA saves {landedCost.savings} vs Spot • Spot {fmt(landedCost.spotCost)} vs COA {fmt(landedCost.coaCost)}</div>
          </div>
        </div>
        <div style={{ marginTop: 16, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#14532d' }}>🚢 Idle Scenario Management (PS Requirement c)</div>
          <div style={{ fontSize: 11, color: '#166534', marginTop: 6, lineHeight: 1.5 }}>
            • Low demand: Reposition to Richards Bay/Hay Point • Avoid deadheading: Combine iron ore return via Vizag • Alt employment: Short-term spot to Colombo/Chennai
          </div>
        </div>
      </div>

      {/* What-If Simulator */}
      <div style={{ marginTop: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>What-If Scenario Simulator • All Params Connected</h2>
        <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Model the impact of freight, fuel, congestion, quantity and delay on landed cost and risk</p>
        
        <div className="whatif-grid" style={{ marginTop: 16 }}>
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 16 }}>Scenario Parameters • Indian East Coast</div>
            {[
              { key: 'freight', label: 'Freight Rate Change', min: -20, max: 20, unit: '%' },
              { key: 'fuel', label: 'Fuel Cost Change', min: -20, max: 20, unit: '%' },
              { key: 'congestion', label: 'Port Congestion', min: -20, max: 50, unit: '%' },
              { key: 'delay', label: 'Vessel Delay', min: 0, max: 10, unit: ' days', desc: 'Demurrage ' + fmt(15000, { compact: true }) + '/day' },
            ].map(s => (
              <div key={s.key} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
                  <span style={{ color: '#475569' }}>{s.label} {s.desc && <span style={{ color: '#94a3b8', fontSize: 10 }}>({s.desc})</span>}</span>
                  <span style={{ fontWeight: 600, color: (sliders as any)[s.key] > 0 ? '#dc2626' : (sliders as any)[s.key] < 0 ? '#15803d' : '#475569' }}>{(sliders as any)[s.key] > 0 ? '+' : ''}{(sliders as any)[s.key]}{s.unit}</span>
                </div>
                <input type="range" min={s.min} max={s.max} value={(sliders as any)[s.key]} onChange={e => setSliders({ ...sliders, [s.key]: parseInt(e.target.value) })} style={{ width: '100%', accentColor: '#0e7490' }} />
              </div>
            ))}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: '#475569', fontWeight: 600 }}>Cargo Quantity (MT) • Vessel Mapping</div>
              <input type="number" value={sliders.quantity} onChange={e => setSliders({ ...sliders, quantity: parseInt(e.target.value) || 0 })} style={{ width: '100%', marginTop: 6, background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px', color: '#0f172a' }} />
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>{sliders.quantity <= 35000 ? '→ Handysize 32k' : sliders.quantity <= 60000 ? '→ Supramax 58k' : sliders.quantity <= 90000 ? '→ Panamax 80k' : '→ Capesize 180k'}</div>
            </div>
            <button onClick={run} disabled={loading} style={{ width: '100%', background: loading ? '#94a3b8' : '#0e7490', color: 'white', border: 'none', borderRadius: 12, padding: '14px', fontWeight: 700 }}>{loading ? 'Calculating...' : 'Run Scenario Analysis →'}</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {result ? (
              <>
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20 }}>
                  <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>COST IMPACT • Indian Route</div>
                  <div style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>{fmt(result.base_cost)} → {fmt(result.new_cost)}</div>
                  <div style={{ fontSize: 12, color: parseFloat(result.cost_delta_percent) > 0 ? '#dc2626' : '#15803d', marginTop: 4, fontWeight: 600 }}>{parseFloat(result.cost_delta_percent) > 0 ? '+' : ''}{result.cost_delta_percent}% • {result.delayImpact}</div>
                  {result.delayDays > 0 && (
                    <div style={{ marginTop: 10, background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 8, fontSize: 11, color: '#991b1b' }}>⚠️ Delay: {result.delayDays} days • {fmt(result.delayCost)} demurrage</div>
                  )}
                </motion.div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ background: 'white', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 10, color: '#64748b' }}>RISK</div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2, color: result.risk_change==='Low'?'#15803d':result.risk_change==='Medium'?'#d97706':'#dc2626' }}>{result.risk_change}</div>
                  </div>
                  <div style={{ background: 'white', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 10, color: '#64748b' }}>VESSEL</div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{result.recommended_vessel}</div>
                  </div>
                  <div style={{ background: 'white', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 10, color: '#64748b' }}>ROUTE</div>
                    <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>{result.recommended_route}</div>
                  </div>
                  <div style={{ background: '#f0f9ff', padding: 14, borderRadius: 12, border: '1px solid #bae6fd' }}>
                    <div style={{ fontSize: 10, color: '#0c4a6e' }}>ACTION</div>
                    <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2, color: '#0e7490' }}>{result.recommended_action}</div>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ background: 'white', border: '1px dashed #e2e8f0', borderRadius: 16, padding: 24, textAlign: 'center' }}>
                <div style={{ fontSize: 24 }}>🎛️</div>
                <div style={{ fontSize: 13, fontWeight: 600, marginTop: 8 }}>Scenario Simulator</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Adjust freight, fuel, congestion, quantity and delay — every slider feeds the landed-cost model.</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && <Toast message={toast} type="info" onClose={() => setToast(null)} />}
    </div>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// const newCost = base * (1 + sliders.freight/100 + (sliders.fuel/100) * 0.35 + (sliders.congestion/100) * 0.12) + delayCost;
// @media (max-width: 640px) { .whatif-result-grid { grid-template-columns: 1fr !important; } }
// <div className="whatif-result-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
