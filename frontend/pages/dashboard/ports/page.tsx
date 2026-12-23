'use client';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ErrorBoundary, Toast } from '@/frontend/components/ErrorBoundary';
import { backendFetchCached } from '@/frontend/hooks/backendCache';
import { normalizePorts } from '@/frontend/lib/apiShapes';
import PortCongestionBadge from '@/frontend/modules/dashboard/components/PortCongestionBadge';
import MapRouteOptimization from '@/frontend/modules/dashboard/components/MapRouteOptimization';
import { CLIENT_PORTS } from '@/frontend/lib/clientPorts';

const MOCK_PORTS = CLIENT_PORTS;


export default function PortsPage() {
  // Content-first: ports render instantly from MOCK_PORTS; a live backend
  // (when available) swaps in real data within 2.5s.
  const [ports, setPorts] = useState<any[]>(MOCK_PORTS);
  const [toast, setToast] = useState<string | null>(null);
  const [selected, setSelected] = useState<any>(null);
  const backendUrl = useBackendUrl();

  useEffect(() => {
    backendFetchCached(`${backendUrl}/ports`).then(d => {
      const nextPorts = normalizePorts(d, MOCK_PORTS);
      if (nextPorts.length) setPorts(nextPorts);
    }).catch(() => {
      // keep mock data — silent
    });
  }, [backendUrl]);

  return (
    <ErrorBoundary>
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <style dangerouslySetInnerHTML={{__html: `@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }`}} suppressHydrationWarning />
      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Port Intelligence</h1>
      <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>East Coast India port infrastructure and operational status • Real-time berth availability</p>

      {/* Route optimization map for the selected port (MapLibre free, offline) */}
      <div style={{ marginTop: 16 }}>
        <MapRouteOptimization
          origin={selected?.name || 'Hay Point, Australia'}
          destination={selected ? `${selected.name.split(',')[0]}, India` : 'Paradip, India'}
          transitDays={13}
          allowableDays={21}
          height={320}
          compact
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12, marginTop: 20 }}>
        {ports.map((p:any, i:number) => (
          <motion.div key={p.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i*0.05 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, cursor: 'pointer' }} onClick={() => setSelected(p)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
              <PortCongestionBadge level={p.status} days={p.congestion_days} />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 8, color: p.status==='Good'?'#15803d':p.status==='Medium'?'#d97706':'#dc2626' }}>{p.draft}m</div>
            <div style={{ fontSize: 11, color: '#64748b' }}>Draft • {p.max_dwt/1000}k DWT max • {p.coords || ''}</div>
            <div style={{ marginTop: 10, fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Congestion</span><span style={{ fontWeight: 600 }}>{p.congestion_days}d</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Waiting</span><span>{p.waiting_hours}h</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Berths</span><span style={{ fontWeight: 600 }}>{p.berth_available} available</span></div>
            </div>
            <div style={{ marginTop: 12, fontSize: 10, color: '#0e7490', fontWeight: 600 }}>Click for details →</div>
          </motion.div>
        ))}
      </div>

      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setSelected(null)}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 480, width: '100%', border: '1px solid #e2e8f0', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>{selected.name}</h3>
              <button onClick={() => setSelected(null)} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}><div style={{ fontSize: 10, color: '#64748b' }}>DRAFT</div><div style={{ fontWeight: 700, fontSize: 16 }}>{selected.draft}m</div></div>
                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}><div style={{ fontSize: 10, color: '#64748b' }}>MAX DWT</div><div style={{ fontWeight: 700, fontSize: 16 }}>{selected.max_dwt/1000}k</div></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Coordinates</span><span>{selected.coords}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Congestion</span><span>{selected.congestion_days} days</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Waiting</span><span>{selected.waiting_hours} hours</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Berths</span><span>{selected.berth_available} available</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Suitable Vessels</span><span>{selected.vessels}</span></div>
              {selected.facilities && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#334155' }}>Facilities</div>
                  <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selected.facilities.map((f: string) => <span key={f} style={{ fontSize: 11, background: '#f0f9ff', border: '1px solid #bae6fd', padding: '4px 8px', borderRadius: 20, color: '#0c4a6e' }}>{f}</span>)}
                  </div>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
              <button onClick={() => setSelected(null)} style={{ flex: 1, background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px', cursor: 'pointer', fontSize: 13 }}>Close</button>
              <button onClick={() => { localStorage.setItem('freightiq_selected_port', JSON.stringify(selected)); setToast(`Selected ${selected.name} as destination`); setSelected(null); }} style={{ flex: 1, background: '#0e7490', color: 'white', border: 'none', borderRadius: 10, padding: '10px', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>Select Port →</button>
            </div>
          </motion.div>
        </div>
      )}

      {toast && <Toast message={toast} type="info" onClose={() => setToast(null)} />}
    </div>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { EAST_COAST_PORTS } from '@/shared/constants/maritime';
// function formatCoords(p: any) {
//   if (!p) return '';
//   if (p.coords) return p.coords;
//   if (p.lat == null || p.lon == null) return '';
//   const lat = `${Math.abs(p.lat).toFixed(2)}°${p.lat >= 0 ? 'N' : 'S'}`;
//   const lon = `${Math.abs(p.lon).toFixed(2)}°${p.lon >= 0 ? 'E' : 'W'}`;
//   return `${lat}, ${lon}`;
// }
// // Content-first: ports render instantly from the shared constants; the API
// // returns the same shape and replaces the list when it responds.
// const [ports, setPorts] = useState<any[]>(EAST_COAST_PORTS);
// Draft • {p.max_dwt/1000}k DWT max • {formatCoords(p)}
// Berths {p.berths}
// Coordinates {formatCoords(selected)}
// Max LOA {selected.loa}m
// {selected.remark && (
//   <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><span style={{ color: '#64748b' }}>Remark</span><span style={{ textAlign: 'right' }}>{selected.remark}</span></div>
// )}
// {selected.cargo?.length > 0 && (
//   Cargo {selected.cargo.map((f: string) => <span key={f} style={{ fontSize: 11, background: '#f0f9ff', border: '1px solid #bae6fd', padding: '4px 8px', borderRadius: 20, color: '#0c4a6e' }}>{f}</span>)}
// )}
