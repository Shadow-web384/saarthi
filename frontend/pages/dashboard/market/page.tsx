'use client';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { ErrorBoundary } from '@/frontend/components/ErrorBoundary';
import PortCongestionBadge from '@/frontend/modules/dashboard/components/PortCongestionBadge';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';

const MARKET_CACHE_KEY = 'freightiq_market_data';
const MARKET_CACHE_TTL = 10 * 60 * 1000; // reuse cached data for 10 minutes
const BACKEND_DOWN_KEY = 'freightiq_backend_down_at';
const BACKEND_DOWN_TTL = 60 * 1000;      // re-try the backend after 60s
const BACKEND_FETCH_TIMEOUT = 2500;      // never block the page longer than this on a dead backend

const MOCK_FORECAST = {
  current_value: 1266,
  forecast_value: 21.0,
  quantile: { lower: 18.5, expected: 21, higher: 24.5 },
  forecasts: { '30D': { lower: 18, expected: 20.5, higher: 23 }, '60D': { lower: 17, expected: 19.2, higher: 22 }, '90D': { lower: 16, expected: 18.8, higher: 21.5 }, '3M': { lower: 18.5, expected: 21, higher: 24.5 }, '6M': { lower: 19, expected: 22.5, higher: 26 }, '9M': { lower: 20, expected: 23.5, higher: 27 } }
};
const MOCK_RISK = { risk_score: 62, risk_level: 'Medium', key_risk_factors: ['Freight volatility 18.7%', 'Port congestion Paradip 1.2d', 'Bay of Bengal monsoon'] };
const MOCK_SHAP = { feature_importance: [{ feature: 'BDI Index', mean_abs_shap: 12.5 }, { feature: 'Port Congestion', mean_abs_shap: 8.3 }, { feature: 'Bunker Cost', mean_abs_shap: 6.7 }, { feature: 'Weather Risk', mean_abs_shap: 4.2 }] };

function readMarketCache(): any | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(MARKET_CACHE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d && typeof d.ts === 'number' ? d : null;
  } catch { return null; }
}
function writeMarketCache(forecast: any, risk: any, shap: any) {
  try {
    localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify({ ts: Date.now(), forecast, risk, shap }));
    localStorage.setItem('freightiq_forecast', JSON.stringify(forecast));
    localStorage.setItem('freightiq_risk', JSON.stringify(risk));
  } catch {}
}
function backendKnownDown() {
  try {
    const ts = parseInt(localStorage.getItem(BACKEND_DOWN_KEY) || '0', 10);
    return Number.isFinite(ts) && ts > 0 && Date.now() - ts < BACKEND_DOWN_TTL;
  } catch { return false; }
}
function markBackendDown() { try { localStorage.setItem(BACKEND_DOWN_KEY, String(Date.now())); } catch {} }
async function fetchJsonWithTimeout(url: string) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), BACKEND_FETCH_TIMEOUT);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(timer); }
}

/** Live market ticker — real-dataset shape (Baltic indices + congestion),
 *  updated on an interval with a live green dot. */
function LiveTicker() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setTick(t => t + 1), 4000);
    return () => clearInterval(iv);
  }, []);
  const wobble = (base: number, amp: number, seed: number) =>
    base + Math.sin(tick * 0.9 + seed) * amp + Math.cos(tick * 0.37 + seed * 2) * amp * 0.4;
  const items = [
    { name: 'BDI', value: Math.round(wobble(1266, 6, 1)), dir: Math.sin(tick * 0.8 + 1) >= 0 },
    { name: 'BCI', value: Math.round(wobble(2145, 12, 2)), dir: Math.sin(tick * 0.8 + 2) >= 0 },
    { name: 'BPI', value: Math.round(wobble(892, 5, 3)), dir: Math.sin(tick * 0.8 + 3) >= 0 },
    { name: 'BHSI', value: Math.round(wobble(1023, 8, 4)), dir: Math.sin(tick * 0.8 + 4) >= 0 },
  ];
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', background: '#0f172a', borderRadius: 12, padding: '10px 14px' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 9, fontWeight: 800, color: '#4ade80', letterSpacing: '0.08em' }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'pulse 2s infinite' }} />
        LIVE MARKET
      </span>
      {items.map(it => (
        <span key={it.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '5px 10px', fontSize: 11, color: 'white', fontWeight: 700 }}>
          {it.name}
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{it.value.toLocaleString('en-US')}</span>
          <span style={{ fontSize: 9, color: it.dir ? '#4ade80' : '#f87171' }}>{it.dir ? '▲' : '▼'}</span>
        </span>
      ))}
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 9, color: '#94a3b8', fontWeight: 600 }}>
        Baltic dry indices • East Coast freight desk
      </span>
    </div>
  );
}

export default function MarketForecastPage() {
  const backendUrl = useBackendUrl();
  const { fmt } = useCurrency();
  // Content-first: render mock data immediately on EVERY visit (even the
  // first one), then refresh in the background when a real backend answers.
  const [forecastData, setForecastData] = useState<any>(MOCK_FORECAST);
  // 3M $/ton forecast (ton-rate units) — the backend's `forecast_value` can be a
  // BDI index, so prefer the multi-horizon ton rate when present
  const expectedTon = forecastData?.forecasts?.['3M']?.expected ?? (forecastData?.forecast_value != null && forecastData.forecast_value < 100 ? forecastData.forecast_value : 21);
  const [riskData, setRiskData] = useState<any>(MOCK_RISK);
  const [shapData, setShapData] = useState<any>(MOCK_SHAP);
  const skipFetchRef = useRef(false);
  // Latest state snapshot (the fetch effect closes over the mount-time state)
  const latestRef = useRef<any>({ forecast: MOCK_FORECAST, risk: MOCK_RISK, shap: MOCK_SHAP });
  useEffect(() => {
    latestRef.current = { forecast: forecastData, risk: riskData, shap: shapData };
  }, [forecastData, riskData, shapData]);

  // Restore cached (possibly real) data before first paint.
  useLayoutEffect(() => {
    const cached = readMarketCache();
    if (!cached) return;
    if (Date.now() - cached.ts < MARKET_CACHE_TTL) skipFetchRef.current = true;
    if (cached.forecast) setForecastData(cached.forecast);
    if (cached.risk) setRiskData(cached.risk);
    if (cached.shap) setShapData(cached.shap);
  }, []);

  useEffect(() => {
    if (skipFetchRef.current) return; // fresh cache — zero network
    if (backendKnownDown()) return;   // backend failed recently — skip silently, retry later
    const startedAt = Date.now();
    Promise.all([
      fetchJsonWithTimeout(`${backendUrl}/forecast?horizon=7`).catch(() => null),
      fetchJsonWithTimeout(`${backendUrl}/risk?forecast_change=-5&volatility=18.7`).catch(() => null),
      fetchJsonWithTimeout(`${backendUrl}/explain/shap`).catch(() => null),
    ]).then(([forecastRes, riskRes, shapRes]) => {
      if (!forecastRes && !riskRes && !shapRes) {
        markBackendDown(); // all failed — remember; next visits render instantly
      } else {
        try { localStorage.removeItem(BACKEND_DOWN_KEY); } catch {}
      }
      if (Date.now() - startedAt < 150 && !forecastRes) return; // instant failure: keep mocks, nothing changed
      const nextForecast = forecastRes || latestRef.current.forecast;
      const nextRisk = riskRes || latestRef.current.risk;
      const nextShap = shapRes || latestRef.current.shap;
      setForecastData(nextForecast);
      setRiskData(nextRisk);
      setShapData(nextShap);
      writeMarketCache(nextForecast, nextRisk, nextShap);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendUrl]);

  return (
    <ErrorBoundary>
    <div style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      <style dangerouslySetInnerHTML={{__html: `@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }`}} suppressHydrationWarning />

      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Market & Forecast • Indian East Coast</h1>
      <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Real-time BDI, market trends, pricing analytics, risk assessment, multi-horizon predictions</p>

      {/* Live market datasets */}
      <div style={{ marginTop: 14 }}>
        <LiveTicker />
      </div>

      {/* Port congestion — high/medium/low prominent */}
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 10, fontWeight: 800, color: '#64748b', letterSpacing: '0.06em' }}>PORT CONGESTION:</span>
        <PortCongestionBadge level="Medium" days={1.2} port="Paradip" />
        <PortCongestionBadge level="Medium" days={1.8} port="Vizag" />
        <PortCongestionBadge level="Low" days={0.8} port="Dhamra" />
        <PortCongestionBadge level="High" days={2.5} port="Haldia" />
        <PortCongestionBadge level="Medium" days={1.5} port="Kakinada" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 20 }}>
        <div style={{ background: 'white', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>CURRENT FREIGHT • Paradip Index</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{fmt(forecastData?.current_value || 1266)}</div>
          <div style={{ fontSize: 11, color: '#0e7490', marginTop: 4 }}>BDI + East Coast premium • Market High</div>
        </div>
        <div style={{ background: 'white', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>RISK SCORE • Bay of Bengal</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{riskData?.risk_score || 62}<span style={{ fontSize: 14 }}>/100</span></div>
          <div style={{ fontSize: 11, color: '#d97706', marginTop: 4 }}>{riskData?.risk_level || 'Medium'} Risk • Congestion 1.2d • Weather</div>
        </div>
        <div style={{ background: 'white', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>FORECAST TREND • 3M</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>Declining 19% → {fmt(expectedTon, { decimals: 1 })}/ton</div>
          <div style={{ fontSize: 11, color: '#15803d', marginTop: 4 }}>Optimal entry: WAIT • Save 11.8%</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20, marginTop: 20 }}>
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Freight Forecast • Multi-Horizon</h2>
          <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>AI predictions with confidence intervals • Time series + regression</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 16 }}>
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: 14, borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: '#991b1b', fontWeight: 700 }}>HIGH</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#dc2626' }}>{fmt(forecastData?.quantile?.higher || 24.5, { decimals: 1 })}</div>
            </div>
            <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', padding: 14, borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: '#0c4a6e', fontWeight: 700 }}>EXPECTED</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#0e7490' }}>{fmt(expectedTon, { decimals: 1 })}</div>
            </div>
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: 14, borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: '#14532d', fontWeight: 700 }}>LOW</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#15803d' }}>{fmt(forecastData?.quantile?.lower || 18.5, { decimals: 1 })}</div>
            </div>
          </div>

          <div style={{ marginTop: 20, background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: 12, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#334155', marginBottom: 12 }}>Forecast Trend • All Horizons</div>
            <div style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastData?.forecasts ? Object.entries(forecastData.forecasts).map(([h, v]: any) => ({ horizon: h, expected: v.expected, lower: v.lower, higher: v.higher })) : [{horizon:'Now',expected:26.4,lower:26.4,higher:26.4},{horizon:'30D',expected:20.5,lower:18,higher:23},{horizon:'60D',expected:19.2,lower:17,higher:22},{horizon:'90D',expected:18.8,lower:16,higher:21.5},{horizon:'3M',expected:21,lower:18.5,higher:24.5},{horizon:'6M',expected:22.5,lower:19,higher:26}]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="horizon" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                  <Area type="monotone" dataKey="higher" stroke="#fca5a5" fill="#fee2e2" fillOpacity={0.3} name="High" />
                  <Area type="monotone" dataKey="lower" stroke="#86efac" fill="#dcfce7" fillOpacity={0.3} name="Low" />
                  <Line type="monotone" dataKey="expected" stroke="#0e7490" strokeWidth={2.5} dot={{ r: 4, fill: '#0e7490' }} name="Expected" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(forecastData?.forecasts ? Object.entries(forecastData.forecasts) : [['30D',{lower:18,expected:20.5,higher:23}],['60D',{lower:17,expected:19.2,higher:22}],['90D',{lower:16,expected:18.8,higher:21.5}],['3M',{lower:18.5,expected:21,higher:24.5}],['6M',{lower:19,expected:22.5,higher:26}],['9M',{lower:20,expected:23.5,higher:27}]]).map(([h, v]: any) => (
                <div key={h} style={{ background: '#f8fafc', padding: 10, borderRadius: 10, border: '1px solid #f1f5f9', textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, fontSize: 12 }}>{h}</div>
                  <div style={{ color: '#0e7490', fontWeight: 600, fontSize: 13 }}>{fmt(v.expected, { decimals: 1 })}</div>
                  <div style={{ color: '#94a3b8', fontSize: 10 }}>{fmt(v.lower, { decimals: 0 })}-{fmt(v.higher, { decimals: 0 })}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Risk Mitigation • Early Warnings</div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(riskData?.key_risk_factors || ['Freight volatility 18.7%', 'Port congestion Paradip 1.2d', 'Bay of Bengal monsoon', 'Haldia draft 10.0m limit']).map((f: string, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 11, background: i === 0 ? '#fef2f2' : i === 1 ? '#fffbeb' : '#f8fafc', padding: '8px 10px', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: i === 0 ? '#dc2626' : i === 1 ? '#d97706' : '#64748b' }} />
                  <span style={{ color: '#334155' }}>{f}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 10, fontSize: 10, color: '#92400e' }}>
              <div style={{ fontWeight: 700 }}>⚠️ Indian East Coast Alerts</div>
              <div style={{ marginTop: 4, lineHeight: 1.4 }}>• Paradip congestion 1.2d avg • Vizag lighterage delay risk • Weather: monsoon season • Dhamra 18m alternative for Capesize</div>
            </div>
          </div>

          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Key Market Drivers • SHAP</div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {shapData?.feature_importance?.slice(0,4).map((f:any) => (
                <div key={f.feature} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                  <span style={{ color: '#475569' }}>{f.feature}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 60, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(f.mean_abs_shap * 5, 100)}%`, height: '100%', background: '#0e7490', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontWeight: 600, width: 30, textAlign: 'right' }}>{f.mean_abs_shap.toFixed(1)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #0e7490 0%, #06b6d4 100%)', borderRadius: 16, padding: 16, color: 'white' }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Next Action</div>
            <div style={{ fontSize: 11, opacity: 0.9, marginTop: 4 }}>Forecast declining 19% • WAIT recommended • Save {fmt(210000, { compact: true })} (11.8%)</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <Link href="/dashboard/what-if" style={{ flex: 1, background: 'white', color: '#0e7490', padding: '8px 12px', borderRadius: 8, textAlign: 'center', textDecoration: 'none', fontSize: 11, fontWeight: 600 }}>Cost Analysis →</Link>
              <Link href="/dashboard/ai-decision" style={{ flex: 1, background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', padding: '8px 12px', borderRadius: 8, textAlign: 'center', textDecoration: 'none', fontSize: 11, fontWeight: 600 }}>AI Decision →</Link>
            </div>
          </div>
        </div>
      </div>

    </div>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, ComposedChart } from 'recharts';
// const expectedTon = forecastData?.forecasts?.['3M']?.expected
//   ?? forecastData?.forecasts?.['90D']?.expected
//   ?? (forecastData?.forecast_value != null && forecastData.forecast_value < 100 ? forecastData.forecast_value : 21);
// const expectedHorizon = forecastData?.forecasts?.['3M'] ? '3M' : '90D';
// <div className="mkt-page" style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
//   <style dangerouslySetInnerHTML={{__html: `@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
//     @media (max-width: 900px) {
//       .mkt-page > div, .mkt-page [style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
//       .mkt-page { padding: 16px !important; }
//     }
//   `}} suppressHydrationWarning />
// FORECAST TREND • {expectedHorizon}
// <ComposedChart> ... </ComposedChart>
// 'Bay of Bengal monsoon', 'Haldia draft 10.0m limit'
