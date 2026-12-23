'use client';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ErrorBoundary } from '@/frontend/components/ErrorBoundary';
import { VESSEL_BASELINES } from '@/frontend/modules/dashboard/components/OperationalDetailsForm';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';
import { backendFetchCached } from '@/frontend/hooks/backendCache';
import { normalizeContractRow, normalizePorts } from '@/frontend/lib/apiShapes';
import { CLIENT_PORTS } from '@/frontend/lib/clientPorts';

// Mid-route rest/refuel point on the Hay Point → Indian East Coast run
const VIA_PORT = { name: 'Colombo, Sri Lanka', tag: 'VIA • REST / REFUEL', note: 'Optional bunker + rest stop, mid-Indian Ocean • 30–40 hrs before India', draft: '16.0m', berths: '7 (bunkering)' };

// SeaRoute map (public/cargo-map) port codes for the Indian East Coast
const SRM_DEST_CODES: Record<string, string> = {
  kolkata: 'INCCU', haldia: 'INHAL', sagar: 'INSGR', sandheads: 'INSGR',
  paradip: 'INPRT', dhamra: 'INDHM', gopalpur: 'INGOP',
  visakhapatnam: 'INVTZ', vizag: 'INVTZ', gangavaram: 'INGGV',
  kakinada: 'INKAK', chennai: 'INMAA', kamarajar: 'INENN', ennore: 'INENN', tuticorin: 'INTUT',
};

const sevStyle = (sev: string) =>
  sev === 'High' ? { bg: '#fef2f2', border: '#fecaca', color: '#dc2626' }
  : sev === 'Medium' ? { bg: '#fffbeb', border: '#fde68a', color: '#d97706' }
  : { bg: '#f0fdf4', border: '#bbf7d0', color: '#15803d' };

const MOCK_PORTS = CLIENT_PORTS;
const MOCK_ROUTES = [
        { vessel: { class: 'Panamax', dwt: 80000 }, best_chain: 'Direct • Paradip 17.5m OK', transit_days: 13, distance_nm: 5000, total_cost: 1987500, per_ton: 26.5, direct_feasible: true, feasibility_reason: 'Draft compatible' },
        { vessel: { class: 'Capesize', dwt: 180000 }, best_chain: 'Lighterage via Vizag', transit_days: 12.5, distance_nm: 4950, total_cost: 2100000, per_ton: 28, direct_feasible: false, feasibility_reason: 'Draft exceeds, needs lighterage' },
];
const MOCK_RISK = { risk_score: 62, risk_level: 'Medium', key_risk_factors: ['Freight volatility 18.7%', 'Port congestion', 'Weather'] };
const MOCK_CONTRACTS = [
        { id: 1, route: 'Hay Point → Paradip', vessel: 'Panamax 80k', cargo: '75k MT Coking Coal', usd: 1800000, type: 'COA', status: 'Active', savings: '11.8%' },
        { id: 2, route: 'Richards Bay → Vizag', vessel: 'Supramax 58k', cargo: '55k MT Thermal Coal', usd: 1200000, type: 'Spot', status: 'Completed', savings: '5%' },
];
const MOCK_ALERTS = [
        { id: 1, severity: 'High', title: 'Paradip Congestion High', desc: 'Waiting time 2.5 days, consider Dhamra 18m', time: '2 hours ago', route: 'Paradip', read: false },
        { id: 2, severity: 'Medium', title: 'Vessel Delay Vizag', desc: 'Panamax availability reduced', time: '5 hours ago', route: 'Vizag', read: false },
        { id: 3, severity: 'Low', title: 'Market Declining', desc: 'Freight rates down 19% - WAIT opportunity', time: '1 day ago', route: 'Market', read: true },
];

export default function OperationsHubPage() {
  const [activeTab, setActiveTab] = useState('routes');
  const backendUrl = useBackendUrl();
  const { fmt } = useCurrency();
  // Content-first: every section renders instantly from mock data; a live
  // backend (when available) swaps in real data within 2.5s — never blocks UI.
  const [ports, setPorts] = useState<any[]>(MOCK_PORTS);
  const [routes, setRoutes] = useState<any[]>(MOCK_ROUTES);
  const [contracts, setContracts] = useState<any[]>(MOCK_CONTRACTS);
  const [alerts, setAlerts] = useState<any[]>(MOCK_ALERTS);
  const [risk, setRisk] = useState<any>(MOCK_RISK);
  // This voyage (set by the Voyage Planner; falls back to the default charter)
  const [voyage, setVoyage] = useState<any>({ origin: 'Hay Point, Australia', destination: 'Paradip, India • 17.5m draft • Odisha', cargoType: 'Coking Coal', quantity: 75000, vessel: 'Panamax 80k DWT', transitDays: 13, deadline: '' });

  useEffect(() => {
    try { const v = localStorage.getItem('freightiq_voyage'); if (v) setVoyage(JSON.parse(v)); } catch {}
  }, []);

  useEffect(() => {
    Promise.all([
      backendFetchCached(`${backendUrl}/ports`).catch(() => null),
      backendFetchCached(`${backendUrl}/optimize`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cargo_quantity: 75000, origin: 'Hay Point, Australia', destination: 'Paradip, India' }) }).catch(() => null),
      backendFetchCached(`${backendUrl}/risk?forecast_change=-5&volatility=18.7`).catch(() => null),
      backendFetchCached(`${backendUrl}/contracts`).catch(() => null),
      backendFetchCached(`${backendUrl}/alerts`).catch(() => null),
    ]).then(([portsRes, routesRes, riskRes, contractsRes, alertsRes]) => {
      if (portsRes) { const nextPorts = normalizePorts(portsRes, MOCK_PORTS); if (nextPorts.length) setPorts(nextPorts); }
      if (routesRes?.feasible_options?.length) setRoutes(routesRes.feasible_options);
      if (riskRes) setRisk(riskRes);
      if (contractsRes) { const list = Array.isArray(contractsRes) ? contractsRes : contractsRes.contracts; if (Array.isArray(list)) setContracts(list.map(normalizeContractRow)); }
      if (alertsRes) setAlerts(Array.isArray(alertsRes) ? alertsRes : alertsRes.alerts);
    });
  }, [backendUrl]);

  const tabs = [
    { id: 'routes', label: 'Routes', icon: '🗺️', desc: 'Voyage routes' },
    { id: 'ports', label: 'Ports', icon: '🏗️', desc: 'Start • Via • Discharge' },
    { id: 'risk', label: 'Risk', icon: '🛡️', desc: 'This route + vessel' },
    { id: 'contracts', label: 'Contracts', icon: '📄', desc: 'COA vs Spot' },
    { id: 'alerts', label: 'Alerts', icon: '🔔', desc: 'Market alerts' },
  ];

  // ---- Voyage context (what the ship is actually doing) ----
  const destPortName = (voyage.destination || 'Paradip, India').split('•')[0].trim();
  const bestRoute = routes[0] || ({} as any);
  const vesselKey = Object.keys(VESSEL_BASELINES).find(k => (voyage.vessel || '').includes(k));
  const vessel = VESSEL_BASELINES[vesselKey || 'Panamax'];
  const destPort = ports.find((p: any) => (p.name || '').startsWith(destPortName.split(',')[0])) || ({} as any);
  const altPort = ports.find((p: any) => (p.name || '').startsWith('Dhamra')) || ({} as any);
  const spotPerTon = bestRoute.per_ton || 26.5;
  const coaPerTon = spotPerTon * (1 - 0.118);
  const qty = voyage.quantity || 75000;
  // SeaRoute map lane: Hay Point (AUHPT) → the voyage's discharge port
  const srmDestCode = SRM_DEST_CODES[(destPortName.split(',')[0].trim() || 'paradip').toLowerCase()] || 'INPRT';
  const srmSrc = `/cargo-map/index.html?origin=AUHPT&dest=${srmDestCode}&speed=2`;

  // ---- Risk items for THIS route + THIS vessel ----
  const draftMargin = destPort.draft ? destPort.draft - vessel.draft : 99;
  const draftRisk = !destPort.draft
    ? { sev: 'Medium', title: 'DRAFT FIT — VERIFY', detail: `Destination draft not confirmed for ${vessel.label} (${vessel.draft}m).` }
    : draftMargin <= 0
      ? { sev: 'High', title: 'DRAFT FIT — BLOCKED', detail: `${vessel.label} draft ${vessel.draft}m exceeds ${destPortName.split(',')[0]} ${destPort.draft}m — cannot enter. Use ${altPort.name?.split(',')[0] || 'Dhamra'} (${altPort.draft}m).` }
      : draftMargin < 0.5
        ? { sev: 'High', title: 'DRAFT FIT — TIGHT MARGIN', detail: `Only ${draftMargin.toFixed(1)}m under ${destPortName.split(',')[0]} draft (${destPort.draft}m). Light ballast / draft survey required.` }
        : { sev: 'Low', title: 'DRAFT FIT — OK', detail: `${vessel.draft}m vessel draft vs ${destPort.draft}m port draft — ${draftMargin.toFixed(1)}m margin. Safe entry.` };

  const congestionSev = destPort.congestion_days >= 2 ? 'High' : destPort.congestion_days >= 1.5 ? 'Medium' : 'Low';
  const bufferDays = voyage.deadline ? Math.round((new Date(voyage.deadline + 'T00:00:00').getTime() - Date.now()) / 86400000 - (voyage.transitDays || 13)) : null;
  const bufferRisk = bufferDays == null
    ? { sev: 'Low', title: 'TIME BUFFER — NONE SET', detail: 'No delivery deadline set in the voyage plan.' }
    : bufferDays <= 2
      ? { sev: 'High', title: 'TIME BUFFER — CRITICAL', detail: `Only ${bufferDays}d buffer before ${voyage.deadline} (${voyage.transitDays}d transit).` }
      : bufferDays <= 5
        ? { sev: 'Medium', title: 'TIME BUFFER — MODERATE', detail: `${bufferDays}d buffer before ${voyage.deadline}.` }
        : { sev: 'Low', title: 'TIME BUFFER — COMFORTABLE', detail: `${bufferDays}d buffer before ${voyage.deadline}.` };

  const riskItems = [
    draftRisk,
    { sev: congestionSev, title: 'PORT CONGESTION', detail: destPort.congestion_days != null ? `${destPortName.split(',')[0]} waiting ${destPort.congestion_days}d avg • ${destPort.waiting_hours}h current. ${congestionSev === 'Low' ? 'Berths available.' : 'Plan berth slot early.'}` : 'Congestion data not available.' },
    { sev: 'Medium', title: 'WEATHER — BAY OF BENGAL', detail: 'Monsoon window (Oct–Nov): gusts 45km/h, waves 2.8m possible near entry. Add 24–48h weather allowance.' },
    { sev: 'Medium', title: 'BUNKER PRICE', detail: `VLSFO ~${fmt(612, { decimals: 0 })}/MT with ±8% volatility over ${bestRoute.distance_nm || 5000} NM. ${VIA_PORT.name.split(',')[0]} bunkering reduces exposure.` },
    bufferRisk,
    { sev: vesselKey === 'Panamax' ? 'Medium' : 'Low', title: 'VESSEL AVAILABILITY', detail: vesselKey === 'Panamax' ? 'Panamax 80k spot pool tight in Q4 — lock the vessel within 5 days.' : `${vessel.label} availability OK on this lane.` },
  ];

  return (
    <ErrorBoundary>
    <div className="ops-page" style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 640px) {
          .ops-page { padding: 16px !important; overflow-x: hidden; }
          .ops-tabs { flex-wrap: wrap !important; overflow-x: visible !important; }
          .ops-tabs > button { padding: 8px 12px !important; flex: 1 1 auto; }
          .ops-route-head { display: none !important; }
          .ops-route-row { grid-template-columns: 1fr 1fr !important; gap: 6px 12px !important; padding: 12px 16px !important; }
          .ops-route-row > div:first-child { grid-column: 1 / -1; }
          .ops-route-row > div:last-child { grid-column: 1 / -1; }
          .ops-risk-grid, .ops-contracts-grid { grid-template-columns: 1fr !important; }
          .ops-contract-row { flex-wrap: wrap; gap: 8px 12px; }
        }
      `}} suppressHydrationWarning />
      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Operations Hub • Indian East Coast</h1>
      <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{voyage.origin} → {destPortName} • {qty.toLocaleString('en-US')} MT {voyage.cargoType} • {voyage.vessel} • {voyage.transitDays} days</p>

      {/* Internal Tabs */}
      <div className="ops-tabs" style={{ display: 'flex', gap: 8, marginTop: 20, overflowX: 'auto', paddingBottom: 8 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 12, background: activeTab === t.id ? '#0e7490' : 'white', border: `1px solid ${activeTab === t.id ? '#0e7490' : '#e2e8f0'}`, color: activeTab === t.id ? 'white' : '#475569', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer' }}>
            <span style={{ fontSize: 16 }}>{t.icon}</span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 12 }}>{t.label}</div>
              <div style={{ fontSize: 10, opacity: 0.7 }}>{t.desc}</div>
            </div>
          </button>
        ))}
      </div>

      <div style={{ marginTop: 20 }}>
        <AnimatePresence mode="wait">
          {/* ============ ROUTES (first tab) ============ */}
          {activeTab === 'routes' && (
            <motion.div key="routes" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
                <div className="ops-route-scroll">
                  <div className="ops-route-table">
                    <div className="ops-route-head" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.6fr 0.6fr 0.8fr 1fr', gap: 16, padding: '12px 20px', background: '#f8fafc', fontSize: 11, fontWeight: 600, color: '#64748b' }}>
                      <div>ROUTE / VESSEL</div><div>DISTANCE</div><div>TRANSIT</div><div>COST</div><div>ACTION</div>
                    </div>
                    {routes.map((r:any,i:number) => (
                      <div key={i} className="ops-route-row" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.6fr 0.6fr 0.8fr 1fr', gap: 16, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center', background: i===0 ? '#f0f9ff' : 'white' }}>
                        <div><div style={{ fontWeight: 600, fontSize: 13 }}>{r.vessel?.class} • {r.best_chain}</div><div style={{ fontSize: 11, color: '#64748b' }}>{r.feasibility_reason}</div></div>
                        <div style={{ fontWeight: 600 }}>{r.distance_nm} NM</div>
                        <div>{r.transit_days} days</div>
                        <div><div style={{ fontWeight: 600 }}>{fmt(r.per_ton, { decimals: 1 })}/ton</div><div style={{ fontSize: 11, color: '#64748b' }}>{fmt(r.total_cost || 0)}</div></div>
                        <div><span style={{ fontSize: 10, background: r.direct_feasible ? '#0e7490' : '#fffbeb', color: r.direct_feasible ? 'white' : '#d97706', padding: '4px 10px', borderRadius: 20 }}>{r.direct_feasible ? 'BEST' : 'Alternate'}</span></div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <span>SeaRoute Voyage Map • Hay Point (AUHPT) → {destPortName.split(',')[0]} ({srmDestCode}) • optimized lane</span>
                  <span style={{ fontSize: 10, background: '#f0f9ff', color: '#0e7490', padding: '4px 8px', borderRadius: 10, border: '1px solid #bae6fd' }}>Interactive • pan / zoom • layers • playback</span>
                </div>
                <iframe
                  key={srmSrc}
                  title="SeaRoute vessel map"
                  src={srmSrc}
                  style={{ width: '100%', height: 560, border: '1px solid #e2e8f0', borderRadius: 16, display: 'block', background: '#0b1220' }}
                />
              </div>
            </motion.div>
          )}

          {/* ============ PORTS — where this ship starts, goes, rests ============ */}
          {activeTab === 'ports' && (
            <motion.div key="ports" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
                <div style={{ background: 'white', border: '2px solid #0e7490', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#0e7490', letterSpacing: '0.08em' }}>🚢 START • LOAD</div>
                  <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6, color: '#0f172a' }}>{voyage.origin}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, lineHeight: 1.5 }}>Coal hub • 5 berths • 19m draft<br />Load {qty.toLocaleString('en-US')} MT {voyage.cargoType}</div>
                </div>
                <div style={{ background: 'white', border: '2px dashed #d97706', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#d97706', letterSpacing: '0.08em' }}>⛽ {VIA_PORT.tag}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6, color: '#0f172a' }}>{VIA_PORT.name}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, lineHeight: 1.5 }}>{VIA_PORT.note}<br />{VIA_PORT.draft} draft • {VIA_PORT.berths}</div>
                </div>
                <div style={{ background: 'white', border: '2px solid #16a34a', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#16a34a', letterSpacing: '0.08em' }}>⚓ DESTINATION • DISCHARGE</div>
                  <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6, color: '#0f172a' }}>{destPortName}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, lineHeight: 1.5 }}>{destPort.draft ? `${destPort.draft}m draft • ${destPort.berth_available} berths • ${destPort.congestion_days}d congestion` : 'Draft/berth data pending'} • {destPort.waiting_hours}h waiting</div>
                </div>
                <div style={{ background: 'white', border: '2px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#64748b', letterSpacing: '0.08em' }}>🔀 ALTERNATE • IF DESTINATION BLOCKED/TIGHT</div>
                  <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6, color: '#0f172a' }}>{altPort.name || 'Dhamra, India'}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, lineHeight: 1.5 }}>{altPort.draft ? `${altPort.draft}m draft • Capesize direct • ${altPort.congestion_days}d congestion` : 'Deep water alternate'} • lighterage not needed</div>
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#334155', marginBottom: 10, letterSpacing: '0.04em' }}>EAST COAST PORT REFERENCE</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
                  {ports.map((p:any,i:number) => (
                    <div key={p.name} style={{ background: 'white', border: `1px solid ${p.name === destPortName ? '#0e7490' : '#e2e8f0'}`, borderRadius: 12, padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}{p.name === destPortName && <span style={{ fontSize: 9, color: '#0e7490', marginLeft: 6, fontWeight: 800 }}>• THIS VOYAGE</span>}</div>
                        <div style={{ fontSize: 10, padding: '3px 8px', borderRadius: 10, background: p.status==='Good'?'#f0fdf4':p.status==='Medium'?'#fffbeb':'#fef2f2', color: p.status==='Good'?'#15803d':p.status==='Medium'?'#d97706':'#dc2626', border: '1px solid #e2e8f0' }}>{p.status}</div>
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 800, marginTop: 8, color: p.status==='Good'?'#15803d':p.status==='Medium'?'#d97706':'#dc2626' }}>{p.draft}m</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{p.max_dwt/1000}k DWT max • {p.berth_available} berths</div>
                      <div style={{ marginTop: 10, fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Congestion</span><span style={{ fontWeight: 600 }}>{p.congestion_days}d</span></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Waiting</span><span>{p.waiting_hours}h</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ============ RISK — for this route + chosen vessel ============ */}
          {activeTab === 'risk' && (
            <motion.div key="risk" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="ops-risk-grid" style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16 }}>
                <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700 }}>Risk Assessment</h3>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{voyage.vessel} • {voyage.origin.split(',')[0]} → {destPortName.split(',')[0]}</div>
                  <div style={{ fontSize: 36, fontWeight: 800, marginTop: 8, color: risk?.risk_level==='Low'?'#15803d':risk?.risk_level==='Medium'?'#d97706':'#dc2626' }}>{risk?.risk_score}/100</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: risk?.risk_level==='Low'?'#15803d':risk?.risk_level==='Medium'?'#d97706':'#dc2626' }}>{risk?.risk_level} overall</div>
                  <div style={{ marginTop: 14, fontSize: 10, color: '#64748b', lineHeight: 1.5, background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: 8, padding: 10 }}>
                    Score covers {riskItems.length} route-specific factors: draft fit, congestion, weather, bunker, schedule, availability.
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {riskItems.map((r: any, i: number) => (
                    <div key={i} style={{ padding: '12px 14px', background: sevStyle(r.sev).bg, border: `1px solid ${sevStyle(r.sev).border}`, borderRadius: 10, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <span style={{ fontSize: 9, fontWeight: 800, color: 'white', background: sevStyle(r.sev).color, padding: '3px 9px', borderRadius: 999, marginTop: 2, flexShrink: 0 }}>{r.sev.toUpperCase()}</span>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{r.title}</div>
                        <div style={{ fontSize: 11, color: '#475569', marginTop: 2, lineHeight: 1.5 }}>{r.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ============ CONTRACTS — COA vs Spot for this voyage ============ */}
          {activeTab === 'contracts' && (
            <motion.div key="contracts" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="ops-contracts-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div style={{ background: 'linear-gradient(135deg, #0e7490 0%, #06b6d4 100%)', borderRadius: 16, padding: 20, color: 'white' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', opacity: 0.85 }}>COA • LONG-TERM (RECOMMENDED)</div>
                  <div style={{ fontSize: 28, fontWeight: 900, marginTop: 8 }}>{fmt(coaPerTon, { decimals: 1 })}<span style={{ fontSize: 12, fontWeight: 600 }}>/ton</span></div>
                  <div style={{ fontSize: 12, marginTop: 6, opacity: 0.9 }}>{qty.toLocaleString('en-US')} MT → <b>{fmt(coaPerTon * qty, { compact: true })}</b> total • rate locked 12 months</div>
                  <div style={{ marginTop: 10, display: 'inline-block', background: 'rgba(255,255,255,0.2)', borderRadius: 999, padding: '4px 12px', fontSize: 11, fontWeight: 800 }}>SAVE {fmt((spotPerTon - coaPerTon) * qty, { compact: true })} (11.8%)</div>
                </div>
                <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', letterSpacing: '0.06em' }}>SPOT • CURRENT MARKET</div>
                  <div style={{ fontSize: 28, fontWeight: 900, marginTop: 8, color: '#0f172a' }}>{fmt(spotPerTon, { decimals: 1 })}<span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>/ton</span></div>
                  <div style={{ fontSize: 12, marginTop: 6, color: '#475569' }}>{qty.toLocaleString('en-US')} MT → <b>{fmt(spotPerTon * qty, { compact: true })}</b> total • floating with BDI (declining 19%)</div>
                  <div style={{ marginTop: 10, display: 'inline-block', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: 999, padding: '4px 12px', fontSize: 11, fontWeight: 800 }}>NO RATE CERTAINTY</div>
                </div>
              </div>

              <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700 }}>Contracts Book</h3>
                  <span style={{ fontSize: 11, background: '#f0fdf4', color: '#15803d', padding: '4px 10px', borderRadius: 20, border: '1px solid #bbf7d0' }}>100% COA saves 11.8%</span>
                </div>
                {contracts.map((c:any) => (
                  <div key={c.id} className="ops-contract-row" style={{ padding: '14px 20px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{c.route} • {c.vessel}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{c.cargo} • {c.type} • {c.status}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700 }}>{fmt(c.usd, { compact: true })}</div>
                      <div style={{ fontSize: 11, color: '#15803d' }}>Saves {c.savings}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ============ ALERTS — for this voyage lane ============ */}
          {activeTab === 'alerts' && (
            <motion.div key="alerts" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', fontSize: 11, color: '#64748b' }}>
                  Alerts for the {voyage.origin.split(',')[0]} → {destPortName.split(',')[0]} lane • {alerts.filter((a: any) => !a.read).length} unread
                </div>
                {alerts.map((a:any) => (
                  <div key={a.id} style={{ padding: '14px 20px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: 12, background: !a.read ? '#f0f9ff' : 'white' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: a.severity==='High'?'#dc2626':a.severity==='Medium'?'#d97706':'#22c55e', marginTop: 6, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{a.title}</div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{a.desc}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>{a.time} • {a.route}</div>
                    </div>
                    <span style={{ fontSize: 9, fontWeight: 800, color: a.severity==='High'?'#dc2626':a.severity==='Medium'?'#d97706':'#15803d', alignSelf: 'center' }}>{a.severity.toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { EAST_COAST_PORTS, VESSEL_BASELINES } from '@/shared/constants/maritime';
// const [ports, setPorts] = useState<any[]>(EAST_COAST_PORTS);
// <div className="ops-page" style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
//   <style dangerouslySetInnerHTML={{__html: `
//     @media (max-width: 900px) {
//       .ops-page { padding: 16px !important; }
//       .ops-page [style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
//     }
//   `}} suppressHydrationWarning />
// <button key={t.id} onClick={() => { if (t.id === 'routes') setActiveTab(t.id); else window.location.assign(`/dashboard/${t.id === 'risk' ? 'risk-center' : t.id}`); }} ...>
// <div style={{ fontWeight: 600 }}>{r.distance_nm ?? '—'} NM</div>
// <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, lineHeight: 1.5 }}>{destPort.draft ? `${destPort.draft}m draft • ${destPort.berths} berths • ${destPort.congestion_days}d congestion` : 'Draft/berth data pending'} • {destPort.waiting_hours}h waiting</div>
// <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6, color: '#0f172a' }}>{altPort.name || 'Dhamra'}</div>
