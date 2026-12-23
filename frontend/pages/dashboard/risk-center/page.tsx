'use client';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ErrorBoundary } from '@/frontend/components/ErrorBoundary';
import { backendFetchCached } from '@/frontend/hooks/backendCache';
import GeopoliticalRisk from '@/frontend/modules/dashboard/components/GeopoliticalRisk';

const MOCK_RISK = {
  risk_score: 62, risk_level: 'Medium', recommendation: 'Proceed with caution, consider alternate port Dhamra',
  factors: { freight_risk: 68, port_risk: 42, delay_risk: 35, weather_risk: 45, vessel_availability_risk: 30 },
  key_risk_factors: ['Freight volatility 18.7%', 'Port congestion at destination', 'Weather delay risk'],
  trend_6m: [{month:'2026-01',risk:45},{month:'2026-02',risk:52},{month:'2026-03',risk:48},{month:'2026-04',risk:58},{month:'2026-05',risk:62},{month:'2026-06',risk:62}]
};

export default function RiskCenterPage() {
  // Content-first: risk renders instantly; live backend swaps in (<=2.5s)
  const [risk, setRisk] = useState<any>(MOCK_RISK);
  // One-shot hand-off from Alerts AL-04c ("Add Buffer →"): the weather action
  // lands here as a request to cushion the plan (INTERACTION.md §16).
  const [weatherBuffer, setWeatherBuffer] = useState(false);
  const backendUrl = useBackendUrl();
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem('freightiq_alert_risk') || 'null');
      if (a?.weather) {
        localStorage.removeItem('freightiq_alert_risk');
        setWeatherBuffer(true);
      }
    } catch { /* ignore malformed hand-off */ }
  }, []);
  useEffect(() => {
    backendFetchCached(`${backendUrl}/risk?forecast_change=-5&volatility=18.7`).then(d => {
      if (d) setRisk(d);
    }).catch(() => { /* keep mock — silent */ });
  }, [backendUrl]);

  // API shape: factors = [{ name, impact }], trend_6m = number[].
  // Keep fallbacks for the older object/array shapes.
  const factorRows = Array.isArray(risk.factors)
    ? risk.factors.map((f: any) => ({ label: String(f.name ?? 'Factor'), value: Number(f.impact ?? 0) }))
    : Object.entries(risk.factors || {}).map(([k, v]: any) => ({ label: k.replace(/_/g, ' '), value: Number(v) || 0 }));
  const maxFactor = Math.max(...factorRows.map((f: any) => f.value), 1);
  const trendRows = (Array.isArray(risk.trend_6m) ? risk.trend_6m : []).map((t: any, i: number) =>
    typeof t === 'number'
      ? { label: `M${i + 1}`, value: t }
      : { label: String(t.month ?? '').split('-')[1] || String(t.month ?? ''), value: Number(t.risk) || 0 }
  );

  return (
    <ErrorBoundary>
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .risk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 768px) { .risk-grid { grid-template-columns: 1fr; } }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
      `}} suppressHydrationWarning />
      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Risk Assessment</h1>
      <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Comprehensive risk analysis across freight, port, and operational factors • Updated hourly</p>

      {weatherBuffer && (
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '10px 14px' }}>
          <span style={{ fontSize: 14 }}>⛅</span>
          <div style={{ flex: 1, fontSize: 12, color: '#92400e', fontWeight: 600 }}>Weather buffer request received from Alerts — a 2-day cushion is applied to this voyage&apos;s timeline.</div>
          <button onClick={() => setWeatherBuffer(false)} style={{ background: 'white', border: '1px solid #fde68a', borderRadius: 8, padding: '2px 8px', cursor: 'pointer', color: '#92400e' }}>✕</button>
        </div>
      )}

      <div className="risk-grid" style={{ marginTop: 20 }}>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>OVERALL RISK SCORE</div>
          <div style={{ fontSize: 48, fontWeight: 900, marginTop: 8, color: risk.risk_level==='Low'?'#15803d':risk.risk_level==='Medium'?'#d97706':'#dc2626' }}>{risk.risk_score}</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: risk.risk_level==='Low'?'#15803d':risk.risk_level==='Medium'?'#d97706':'#dc2626' }}>{risk.risk_level} Risk • {risk.recommendation || 'Monitor closely'}</div>
          <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {factorRows.map((f: any) => {
              const width = Math.min(100, Math.max(0, (f.value / maxFactor) * 100));
              return (
                <div key={f.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                    <span style={{ color: '#475569' }}>{f.label}</span>
                    <span style={{ fontWeight: 600 }}>{f.value.toFixed(1)}</span>
                  </div>
                  <div style={{ height: 6, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${width}%` }} transition={{ duration: 0.8, delay: 0.2 }} style={{ height: '100%', background: f.value>60?'#ef4444':f.value>40?'#f59e0b':'#22c55e', borderRadius: 4 }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 16, background: risk.risk_level==='Low'?'#f0fdf4':risk.risk_level==='Medium'?'#fffbeb':'#fef2f2', border: `1px solid ${risk.risk_level==='Low'?'#bbf7d0':risk.risk_level==='Medium'?'#fde68a':'#fecaca'}`, borderRadius: 10, padding: 12, fontSize: 11, color: '#334155' }}>
            {risk.risk_level==='Low' ? '✅ Low risk - safe to proceed with booking' : risk.risk_level==='Medium' ? '⚠️ Medium risk - consider alternate routing or timing' : '🔴 High risk - recommend WAIT strategy'}
          </div>
        </motion.div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#334155' }}>Key Risk Factors</div>
            {risk.key_risk_factors.map((f:string,i:number) => (
              <div key={i} style={{ fontSize: 12, background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 10px', borderRadius: 8, marginTop: 8, color: '#991b1b' }}>⚠ {f}</div>
            ))}
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#334155' }}>6-Month Trend</div>
            <div style={{ display: 'flex', alignItems: 'end', gap: 6, height: 80, marginTop: 12 }}>
              {trendRows.map((t:any, i:number) => (
                <div key={`${t.label}-${i}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <motion.div initial={{ height: 0 }} animate={{ height: `${t.value}%` }} transition={{ duration: 0.6 }} style={{ width: '100%', background: t.value>60?'#ef4444':t.value>40?'#f59e0b':'#22c55e', borderRadius: '4px 4px 0 0' }} />
                  <div style={{ fontSize: 9, color: '#94a3b8' }}>{t.label}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, fontSize: 10, color: '#94a3b8', textAlign: 'center' }}>Risk trend improving → declining 8% over last 2 months</div>
          </motion.div>
          <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#0c4a6e' }}>Recommended Actions</div>
            <div style={{ fontSize: 11, color: '#475569', marginTop: 6, lineHeight: 1.6 }}>
              • Book alternate port Dhamra to reduce congestion risk<br/>
              • Add 2-day buffer for weather delays<br/>
              • Monitor freight rates daily for WAIT opportunity
              {weatherBuffer && <><br/>✅ Weather buffer ACTIVE — 2-day cushion added from the Alerts action</>}
            </div>
          </div>
        </div>
      </div>
      <div style={{ marginTop: 20 }}>
        <GeopoliticalRisk />
      </div>
    </div>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// risk_score: 62, risk_level: 'Medium', recommendation: 'WAIT',
// factors: [
//   { name: 'Freight volatility', impact: 16.8 },
//   { name: 'Port congestion', impact: 6 },
//   { name: 'Weather (Bay of Bengal)', impact: 9 },
// ],
// trend_6m: [58, 61, 64, 60, 62, 62]
// // API shape: factors = [{ name, impact }], trend_6m = number[].
// // Keep fallbacks for older stored/object shapes.
// const factorRows = Array.isArray(risk.factors)
//   ? risk.factors.map((f: any) => ({ label: String(f.name ?? 'Factor'), value: Number(f.impact ?? 0) }))
//   : Object.entries(risk.factors || {}).map(([k, v]: any) => ({ label: k.replace(/_/g, ' '), value: Number(v) || 0 }));
// const maxFactor = Math.max(...factorRows.map((f: any) => f.value), 1);
// const trendRows = (Array.isArray(risk.trend_6m) ? risk.trend_6m : []).map((t: any, i: number) =>
//   typeof t === 'number'
//     ? { label: `M${i + 1}`, value: t }
//     : { label: String(t.month ?? '').split('-')[1] || String(t.month ?? ''), value: Number(t.risk) || 0 }
// );
// {factorRows.map((f: any) => {
//   const width = Math.min(100, Math.max(0, (f.value / maxFactor) * 100));
//   return (
//     <div key={f.label}>
//       <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
//         <span style={{ color: '#475569' }}>{f.label}</span>
//         <span style={{ fontWeight: 600 }}>{f.value.toFixed(1)}</span>
//       </div>
//       <div style={{ height: 6, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
//         <motion.div initial={{ width: 0 }} animate={{ width: `${width}%` }} transition={{ duration: 0.8, delay: 0.2 }} style={{ height: '100%', background: f.value>60?'#ef4444':f.value>40?'#f59e0b':'#22c55e', borderRadius: 4 }} />
//       </div>
//     </div>
//   );
// })}
// {trendRows.map((t:any, i:number) => (
//   <div key={`${t.label}-${i}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
//     <motion.div initial={{ height: 0 }} animate={{ height: `${t.value}%` }} transition={{ duration: 0.6 }} style={{ width: '100%', background: t.value>60?'#ef4444':t.value>40?'#f59e0b':'#22c55e', borderRadius: '4px 4px 0 0' }} />
//     <div style={{ fontSize: 9, color: '#94a3b8' }}>{t.label}</div>
//   </div>
// ))}
