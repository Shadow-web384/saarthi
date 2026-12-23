'use client';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { ErrorBoundary, Toast } from '@/frontend/components/ErrorBoundary';
import RoleBasedOverview from '@/frontend/modules/dashboard/components/RoleBasedOverview';
import OperationalDetailsForm, { OpDetails } from '@/frontend/modules/dashboard/components/OperationalDetailsForm';
import ETAPrediction from '@/frontend/modules/dashboard/components/ETAPrediction';
import { useLoadingHazy } from '@/frontend/modules/dashboard/components/LoadingHazyDashboard';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';
import { backendFetch } from '@/frontend/hooks/backendFetch';
import { backendFetchCached } from '@/frontend/hooks/backendCache';

// Show the cargo-ship intro animation ONLY the very first time the dashboard
// loads in a session — never again on section re-visits (module scope survives
// SPA route changes, resets on full page reload).
let voyageIntroShown = false;

export default function DashboardPage() {
  const backendUrl = useBackendUrl();
  const { fmt } = useCurrency();
  const { show: showHazy } = useLoadingHazy();

  const [voyage, setVoyage] = useState({
    origin: 'Hay Point, Australia',
    destination: 'Paradip, India • 17.5m draft • Odisha',
    cargoType: 'Coking Coal',
    quantity: 75000,
    deadline: '2026-11-15',
    transitDays: 13,
    vessel: 'Panamax 80k DWT'
  });
  const [step, setStep] = useState(1);
  const [optimizeData, setOptimizeData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string, type: 'info' | 'error' | 'success' } | null>(null);
  const [handoffNote, setHandoffNote] = useState<string | null>(null);
  const handoffDestRef = useRef<string | null>(null);

  // One-shot hand-offs from other dashboard sections (INTERACTION.md §16):
  //  • freightiq_alert_booking — written by AL-04d ("BOOK →") on Alerts
  //  • freightiq_selected_port — written by PT-03 ("Select Port →") on Ports
  // Both are read-then-deleted, so each write is consumed exactly once.
  useEffect(() => {
    let note: string | null = null;
    let dest = 'Paradip, India';
    try {
      const booking = JSON.parse(localStorage.getItem('freightiq_alert_booking') || 'null');
      if (booking) {
        localStorage.removeItem('freightiq_alert_booking');
        note = `Booking request from Alerts • ${booking.port || 'Dhamra'} • ${booking.action || 'BOOK'} — confirm the voyage below.`;
      }
    } catch { /* ignore malformed hand-off */ }
    try {
      const port = JSON.parse(localStorage.getItem('freightiq_selected_port') || 'null');
      if (port?.name) {
        localStorage.removeItem('freightiq_selected_port');
        dest = String(port.name).includes('India') ? port.name : `${port.name}, India`;
        note = `${note ? note + ' ' : ''}Destination set to ${dest} from Port Intelligence.`;
      }
    } catch { /* ignore malformed hand-off */ }
    if (dest !== 'Paradip, India') {
      handoffDestRef.current = dest;
      setVoyage(prev => ({ ...prev, destination: dest }));
    }
    if (note) setHandoffNote(note);
  }, []);

  useEffect(() => { if (backendUrl) fetchBackendData(); }, [backendUrl]);

  // center-screen cargo-ship loader — ONLY the very first dashboard load of
  // the session (not on section re-visits or on "Analyze" re-optimizations;
  // those have their own on-demand overlays where genuinely needed).
  useEffect(() => {
    if (!loading || voyageIntroShown) return;
    voyageIntroShown = true;
    const hide = showHazy('Preparing voyage plan…', 'loading');
    return () => hide();
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchBackendData = async () => {
    setLoading(true);
    try {
      const data = await backendFetchCached(`${backendUrl}/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cargo_quantity: voyage.quantity, origin: 'Hay Point, Australia', destination: handoffDestRef.current || 'Paradip, India' })
      });
      if (!data) throw new Error('no backend data');
      setOptimizeData(data);
    } catch {
      setOptimizeData({
        feasible_options: [
          { vessel: { class: 'Panamax', dwt: 80000, draft: 14, loa: 225 }, direct_feasible: true, best_chain: 'Direct • Paradip 17.5m OK', transit_days: 13, total_cost: 1987500, per_ton: 26.5, feasibility_reason: 'Draft 14m < 17.5m, LOA 225m < 280m, 3 berths' },
          { vessel: { class: 'Capesize', dwt: 180000, draft: 18.5, loa: 290 }, direct_feasible: false, best_chain: 'Lighterage via Vizag', transit_days: 12.5, total_cost: 2100000, per_ton: 28, feasibility_reason: 'Draft 18.5m > 17.5m, needs Vizag/Dhamra' },
          { vessel: { class: 'Supramax', dwt: 58000, draft: 12.8, loa: 190 }, direct_feasible: true, best_chain: 'Direct • All East Coast', transit_days: 14, total_cost: 1850000, per_ton: 24.5, feasibility_reason: 'Draft 12.8m OK for all, Haldia borderline' },
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  const runOptimization = async (od?: OpDetails) => {
    const payload = od || null;
    setLoading(true);
    try {
      const data = await backendFetch(`${backendUrl}/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cargo_quantity: payload?.quantity ?? voyage.quantity,
          origin: payload?.origin ?? voyage.origin,
          destination: payload ? payload.discharge.split('•')[0].trim() : voyage.destination,
          timing_window: payload?.deadline ?? voyage.deadline
        })
      });
      if (!data) throw new Error('no backend data');
      setOptimizeData(data);
      if (data.best_option) {
        setVoyage(prev => ({ ...prev, transitDays: data.best_option.transit_days, feasibleChain: data.best_option.best_chain, directFeasible: data.best_option.direct_feasible, vessel: `${data.best_option.vessel.class} ${data.best_option.vessel.dwt/1000}k DWT` }));
      }
      localStorage.setItem('freightiq_optimize', JSON.stringify(data));
      localStorage.setItem('freightiq_voyage', JSON.stringify(payload ? { ...voyage, quantity: payload.quantity, origin: payload.origin, destination: payload.discharge, cargoType: payload.commodityType, deadline: payload.deadline, vessel: payload.vesselBaseline } : voyage));
      setToast({ msg: 'Voyage optimized for Indian East Coast', type: 'success' });
    } catch {}
    setLoading(false);
  };

  const onAnalyze = (od: OpDetails) => {
    const hide = showHazy('Optimizing route…');
    setVoyage(prev => ({
      ...prev,
      origin: od.origin,
      destination: od.discharge,
      cargoType: od.commodityType,
      quantity: od.quantity,
      deadline: od.deadline,
      vessel: od.vesselBaseline,
    }));
    runOptimization(od).then(() => hide());
    setStep(2);
  };

  const allowableDays = Math.max(1, Math.round((new Date(voyage.deadline + 'T00:00:00').getTime() - Date.now()) / 86400000));

  return (
    <ErrorBoundary>
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .voyage-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 1024px) { .voyage-grid { grid-template-columns: 1fr; } .main-container { padding-top: 48px !important; } }
      `}} suppressHydrationWarning />

      <div className="main-container" style={{ maxWidth: 1280, margin: '0 auto', padding: '24px' }}>

        {/* One-shot hand-off notice (Alerts "BOOK →" / Ports "Select Port →") */}
        {handoffNote && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 12, padding: '10px 14px', marginBottom: 16 }}>
            <span style={{ fontSize: 14 }}>🔔</span>
            <div style={{ flex: 1, fontSize: 12, color: '#0c4a6e', fontWeight: 600 }}>{handoffNote}</div>
            <button onClick={() => setHandoffNote(null)} style={{ background: 'white', border: '1px solid #bae6fd', borderRadius: 8, padding: '2px 8px', cursor: 'pointer', color: '#0e7490' }}>✕</button>
          </div>
        )}

        {/* Role-based overview — shipper vs vessel owner */}
        <RoleBasedOverview />

        {/* Only 2 pills - Voyage + Feasibility as requested */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          <button onClick={() => setStep(1)} style={{ padding: '10px 18px', borderRadius: 999, background: step === 1 ? '#0e7490' : 'white', border: `1px solid ${step === 1 ? '#0e7490' : '#e2e8f0'}`, color: step === 1 ? 'white' : '#475569', fontSize: 13, fontWeight: 600 }}>
            <span style={{ width: 20, height: 20, borderRadius: '50%', background: step === 1 ? 'white' : '#f1f5f9', color: step === 1 ? '#0e7490' : '#64748b', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, marginRight: 8 }}>1</span>Voyage
          </button>
          <button onClick={() => setStep(2)} style={{ padding: '10px 18px', borderRadius: 999, background: step === 2 ? '#0e7490' : 'white', border: `1px solid ${step === 2 ? '#0e7490' : '#e2e8f0'}`, color: step === 2 ? 'white' : '#475569', fontSize: 13, fontWeight: 600 }}>
            <span style={{ width: 20, height: 20, borderRadius: '50%', background: step === 2 ? 'white' : '#f1f5f9', color: step === 2 ? '#0e7490' : '#64748b', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, marginRight: 8 }}>2</span>Feasibility
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20 }}>
          <div>
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 24 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Voyage Planning • Indian East Coast</h2>
                  <p style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Enforced cargo details flow — commodity, quantity, origin, discharge, draft, bunker, road distance, vessel baseline (interconnected)</p>
                  <div style={{ marginTop: 20 }}>
                    <OperationalDetailsForm onAnalyze={onAnalyze} analyzeLabel="Analyze • Indian Port Constraints →" />
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 24 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Vessel & Route Feasibility • Indian Infra</h2>
                  <p style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Optimized route with ETA • Draft, LOA, cargo handling for East Coast</p>

                  {/* ETA prediction — total allowable time */}
                  <div style={{ marginTop: 16 }}>
                    <ETAPrediction
                      origin={voyage.origin}
                      destination={voyage.destination}
                      transitDays={voyage.transitDays}
                      allowableDays={allowableDays}
                      deadline={voyage.deadline}
                    />
                  </div>

                  <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(optimizeData?.feasible_options || []).slice(0,3).map((opt:any,i:number) => (
                      <div key={i} style={{ padding: 14, borderRadius: 12, background: opt.direct_feasible ? '#f0fdf4' : '#fef2f2', border: `1px solid ${opt.direct_feasible ? '#bbf7d0' : '#fecaca'}`, display: 'flex', justifyContent: 'space-between' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{opt.vessel.class} • {opt.best_chain}</div>
                          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{opt.transit_days} days • {fmt(opt.total_cost)} • Draft {opt.vessel.draft}m</div>
                          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{opt.feasibility_reason}</div>
                        </div>
                        <div style={{ fontSize: 11, background: opt.direct_feasible ? '#0e7490' : '#dc2626', color: 'white', padding: '4px 10px', borderRadius: 20, height: 'fit-content', marginLeft: 8 }}>{opt.direct_feasible ? 'RECOMMENDED' : 'CONSTRAINED'}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 16, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, padding: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#0c4a6e' }}>🇮🇳 Indian East Coast Infra</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8, fontSize: 10, color: '#334155' }}>
                      <div>• Paradip: 17.5m, 280m LOA, 3 berths</div>
                      <div>• Vizag: 16.5m, 260m LOA, 2 berths</div>
                      <div>• Dhamra: 18m, 320m LOA, Capesize</div>
                      <div>• Haldia: 10m, 180m LOA, Handysize</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                    <button onClick={() => setStep(1)} style={{ flex: 1, background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px' }}>Back</button>
                    <Link href="/dashboard/market" style={{ flex: 2, background: '#0e7490', color: 'white', border: 'none', borderRadius: 10, padding: '12px', fontWeight: 600, textAlign: 'center', textDecoration: 'none' }}>Market & Forecast →</Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 600 }}>VOYAGE SUMMARY • Indian Coast</div>
              <div style={{ fontSize: 12, color: '#475569', marginTop: 8, lineHeight: 1.7 }}>
                <div>🌊 {voyage.origin} → {voyage.destination.split('•')[0]}</div>
                <div>📦 {voyage.quantity.toLocaleString()} MT {voyage.cargoType}</div>
                <div>🚢 {voyage.vessel} • {voyage.transitDays} days</div>
                <div>📅 {voyage.deadline} (allowable {allowableDays}d)</div>
                <div style={{ marginTop: 6, fontSize: 10, background: '#fffbeb', padding: '4px 8px', borderRadius: 6, border: '1px solid #fde68a' }}>🇮🇳 Paradip 17.5m • Dhamra 18m</div>
              </div>
            </div>
            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Next Steps</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link href="/dashboard/market" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, textDecoration: 'none' }}>
                  <span>📈</span><div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>Market & Forecast</div><div style={{ fontSize: 10, color: '#64748b' }}>BDI, trends, risk</div></div><span style={{ color: '#0e7490' }}>→</span>
                </Link>
                <Link href="/dashboard/what-if" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, textDecoration: 'none' }}>
                  <span>💰</span><div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>Cost & What-If</div><div style={{ fontSize: 10, color: '#64748b' }}>Landed cost, scenarios</div></div><span>→</span>
                </Link>
                <Link href="/dashboard/ai-decision" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, textDecoration: 'none' }}>
                  <span>✨</span><div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>AI Decision</div><div style={{ fontSize: 10, color: '#92400e' }}>BOOK/WAIT • Final</div></div><span style={{ color: '#d97706' }}>→</span>
                </Link>
                <Link href="/dashboard/operations" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, textDecoration: 'none' }}>
                  <span>🏗️</span><div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>Operations Hub</div><div style={{ fontSize: 10, color: '#15803d' }}>Ports, Routes, Contracts</div></div><span style={{ color: '#15803d' }}>→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// } catch {
//   // Offline/local fallback: compute options from the user's own inputs and persist.
//   const qty = payload?.quantity ?? voyage.quantity;
//   const destText = payload ? payload.discharge.split('•')[0].trim() : voyage.destination;
//   const { EAST_COAST_PORTS, VESSEL_BASELINES } = await import('@/shared/constants/maritime');
//   const dest = EAST_COAST_PORTS.find((p) => destText.includes(p.name)) ?? EAST_COAST_PORTS[0];
//   const feasible_options = Object.entries(VESSEL_BASELINES).map(([cls, v]) => {
//     const direct = dest.draft >= v.draft && (payload?.draft ?? 14) <= dest.draft;
//     const perTon = cls === 'Handysize' ? 34 : cls === 'Supramax' ? 24.5 : cls === 'Panamax' ? 26.5 : 28;
//     return {
//       vessel: { class: cls, dwt: v.dwt, draft: v.draft, loa: v.loa },
//       direct_feasible: direct && v.dwt >= qty * 0.9,
//       best_chain: direct ? `Direct • ${dest.name} ${dest.draft}m OK` : `Lighterage • draft ${v.draft}m > ${dest.draft}m`,
//       transit_days: cls === 'Capesize' ? 12.5 : cls === 'Panamax' ? 13 : cls === 'Supramax' ? 14 : 16,
//       total_cost: Math.round(qty * perTon),
//       per_ton: perTon,
//       feasibility_reason: direct ? `Draft ${v.draft}m ≤ ${dest.draft}m, LOA ${v.loa}m, ${dest.berths} berths` : `Draft ${v.draft}m exceeds ${dest.name} ${dest.draft}m`,
//     };
//   });
//   const best_option = feasible_options.slice().sort((a, b) => Number(b.direct_feasible) - Number(a.direct_feasible) || a.total_cost - b.total_cost)[0];
//   const fallback = { feasible_options, best_option, origin_port: payload?.origin ?? voyage.origin, destination_port: dest.name };
//   setOptimizeData(fallback);
//   setVoyage((prev) => ({
//     ...prev,
//     quantity: qty,
//     origin: payload?.origin ?? prev.origin,
//     destination: payload?.discharge ?? prev.destination,
//     cargoType: payload?.commodityType ?? prev.cargoType,
//     deadline: payload?.deadline ?? prev.deadline,
//     transitDays: best_option.transit_days,
//     feasibleChain: best_option.best_chain,
//     directFeasible: best_option.direct_feasible,
//     vessel: `${best_option.vessel.class} ${best_option.vessel.dwt / 1000}k DWT`,
//   }));
//   try {
//     localStorage.setItem('freightiq_optimize', JSON.stringify(fallback));
//     localStorage.setItem('freightiq_voyage', JSON.stringify({ ...voyage, quantity: qty, origin: payload?.origin ?? voyage.origin, destination: payload?.discharge ?? voyage.destination, cargoType: payload?.commodityType ?? voyage.cargoType, deadline: payload?.deadline ?? voyage.deadline, vessel: payload?.vesselBaseline ?? voyage.vessel }));
//   } catch { /* storage unavailable */ }
//   setToast({ msg: 'Backend offline — feasibility computed locally from your inputs', type: 'info' });
// }
// @media (max-width: 1024px) { .voyage-grid { grid-template-columns: 1fr; } .main-container { padding: 16px !important; } }
// @media (max-width: 640px) { .voyage-grid [style*="grid-template-columns"] { grid-template-columns: 1fr 1fr !important; } }
// <div className="voyage-grid">
// <div>• Haldia: 10.0m, 240m LOA, Handysize</div>
