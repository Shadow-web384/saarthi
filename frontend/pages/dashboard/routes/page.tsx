'use client';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { useState, useEffect } from 'react';
import RouteMap, { EAST_COAST_PORTS } from '@/frontend/modules/dashboard/components/RouteMap';
import { ErrorBoundary, Toast } from '@/frontend/components/ErrorBoundary';
import { backendFetchCached } from '@/frontend/hooks/backendCache';
import { mergeBookedVoyage, mergeDestinationPort, mergeOriginPort } from '@/frontend/lib/apiShapes';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';
import MapRouteOptimization from '@/frontend/modules/dashboard/components/MapRouteOptimization';
import ETAPrediction from '@/frontend/modules/dashboard/components/ETAPrediction';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';

const MOCK_ROUTES = [
  { vessel: { class: 'Panamax', dwt: 80000 }, best_chain: 'Direct', transit_days: 13, distance_nm: 5000, total_cost: 1987500, per_ton: 26.5, direct_feasible: true, feasibility_reason: 'Draft compatible', route: 'Hay Point → Paradip' },
  { vessel: { class: 'Capesize', dwt: 180000 }, best_chain: 'Lighterage via Vizag', transit_days: 12.5, distance_nm: 4950, total_cost: 2100000, per_ton: 28.0, direct_feasible: false, feasibility_reason: 'Draft exceeds port limit, requires lighterage', route: 'Hay Point → Vizag → Paradip' },
];
const MOCK_ORIGIN_PORT = { name: 'Hay Point, Australia', coords: [-21.28, 149.30] };
const MOCK_DEST_PORT = { name: 'Paradip, India', coords: [20.26, 86.65] };

export default function RoutesPage() {
  // Content-first: routes render instantly; live backend swaps in (<=2.5s)
  const [routes, setRoutes] = useState<any[]>(MOCK_ROUTES);
  const [originPort, setOriginPort] = useState<any>(MOCK_ORIGIN_PORT);
  const [destPort, setDestPort] = useState<any>(MOCK_DEST_PORT);

  // one-shot hand-off from an Alerts action ("Alternate Port").
  // Read after mount so the first client render matches the server render.
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem('freightiq_alert_route') || 'null');
      if (a?.destination) {
        localStorage.removeItem('freightiq_alert_route');
        const p = EAST_COAST_PORTS.find(pp => pp.name === String(a.destination).split(',')[0]);
        setDestPort({ name: a.destination, coords: p ? [p.lat, p.lon] : [20.77, 86.95] });
      }
    } catch {}
  }, []);
  const backendUrl = useBackendUrl();
  const { fmt } = useCurrency();
  const [toast, setToast] = useState<string | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<number>(0);
  const router = useRouter();

  const apiOrigin = String(originPort?.name || 'Hay Point, Australia');
  const apiDestination = String(destPort?.name || 'Paradip, India').split(',')[0].trim();
  useEffect(() => {
    backendFetchCached(`${backendUrl}/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cargo_quantity: 75000, origin: apiOrigin, destination: apiDestination })
    }).then(d => {
      if (d?.feasible_options?.length) {
        setRoutes(d.feasible_options);
        if (d.origin_port) setOriginPort((prev: any) => mergeOriginPort(prev, d.origin_port));
        if (d.destination_port) setDestPort((prev: any) => mergeDestinationPort(prev, d.destination_port, EAST_COAST_PORTS));
      }
    }).catch(() => { /* keep mock routes — silent */ });
  }, [backendUrl, apiDestination, apiOrigin]);

  // Restore the route another section last selected — RT-01/02/04 write
  // freightiq_selected_route, which had no reader (INTERACTION.md §16).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('freightiq_selected_route') || 'null');
      if (!saved) return;
      const idx = routes.findIndex(r => r.vessel?.class === saved.vessel?.class && r.best_chain === saved.best_chain);
      if (idx > 0) setSelectedRoute(idx);
    } catch { /* ignore malformed hand-off */ }
  }, [routes]);

  const selectRoute = (route: any, index: number) => {
    setSelectedRoute(index);
    localStorage.setItem('freightiq_selected_route', JSON.stringify(route));
    setToast(`Selected ${route.vessel?.class} • ${route.best_chain} - Saved to voyage`);
    // Optionally navigate to dashboard
  };

  const bookRoute = (route: any) => {
    localStorage.setItem('freightiq_selected_route', JSON.stringify(route));
    let existing: any = null;
    try { existing = JSON.parse(localStorage.getItem('freightiq_voyage') || 'null'); } catch { existing = null; }
    localStorage.setItem('freightiq_voyage', JSON.stringify(mergeBookedVoyage(existing, route)));
    setToast(`Booking ${route.vessel?.class} - Redirecting to dashboard...`);
    setTimeout(() => router.push('/dashboard'), 800);
  };

  return (
    <ErrorBoundary>
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <style dangerouslySetInnerHTML={{__html: `
        .routes-table-header { display: grid; grid-template-columns: 1.2fr 0.6fr 0.6fr 0.8fr 1fr; gap: 16px; padding: 12px 20px; background: #f8fafc; font-size: 11px; color: #64748b; font-weight: 600; }
        .routes-row { display: grid; grid-template-columns: 1.2fr 0.6fr 0.6fr 0.8fr 1fr; gap: 16px; padding: 14px 20px; border-top: 1px solid #f1f5f9; align-items: center; transition: all 0.2s; cursor: pointer; }
        .routes-row:hover { background: #f8fafc !important; }
        .routes-row.selected { background: #f0f9ff !important; border-left: 3px solid #0e7490; }
        .summary-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
        @media (max-width: 768px) {
          .routes-table-header { display: none; }
          .routes-row { grid-template-columns: 1fr; gap: 8px; padding: 16px; }
          .summary-grid { grid-template-columns: 1fr; }
        }
      `}} suppressHydrationWarning />
      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Route Explorer</h1>
      <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Optimized routes with real maritime coordinates • Click to select • Dynamic map</p>

      {/* Map route optimization with ETA (MapLibre free, offline-capable) */}
      <div style={{ marginTop: 16 }}>
        <MapRouteOptimization
          origin={originPort?.name || 'Hay Point, Australia'}
          destination={destPort?.name || 'Paradip, India'}
          transitDays={routes[selectedRoute]?.transit_days}
          allowableDays={21}
          height={380}
        />
      </div>
      <div style={{ marginTop: 14 }}>
        <ETAPrediction
          origin={originPort?.name || 'Hay Point, Australia'}
          destination={destPort?.name || 'Paradip, India'}
          transitDays={routes[selectedRoute]?.transit_days || 13}
          allowableDays={21}
        />
      </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginTop: 20, background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
          <div className="routes-table-header">
            <div>ROUTE / VESSEL</div><div>DISTANCE</div><div>TRANSIT</div><div>COST</div><div>ACTION</div>
          </div>
          {routes.map((r:any,i:number) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 5 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: i*0.05 }} 
              className={`routes-row ${selectedRoute === i ? 'selected' : ''}`}
              onClick={() => selectRoute(r, i)}
              style={{ background: selectedRoute === i ? '#f0f9ff' : i===0 ? '#f8fafc' : 'white' }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  {r.vessel?.class} • {r.best_chain}
                  {selectedRoute === i && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#0e7490' }} />}
                </div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{r.route || 'Hay Point → Paradip'} • {r.feasibility_reason}</div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{r.distance_nm} NM</div>
              <div style={{ fontSize: 13 }}>{r.transit_days} days</div>
              <div><div style={{ fontWeight: 600 }}>{fmt(r.per_ton, { decimals: 1 })}/ton</div><div style={{ fontSize: 11, color: '#64748b' }}>{fmt(r.total_cost || 0)}</div></div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {i===0 ? (
                  <span style={{ fontSize: 10, background: '#0e7490', color: 'white', padding: '4px 10px', borderRadius: 20, fontWeight: 600 }}>BEST</span>
                ) : (
                  <span style={{ fontSize: 10, background: r.direct_feasible?'#f0fdf4':'#fffbeb', color: r.direct_feasible?'#15803d':'#d97706', padding: '4px 10px', borderRadius: 20, border: '1px solid #e2e8f0' }}>{r.direct_feasible ? 'Feasible' : 'Alternate'}</span>
                )}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => { e.stopPropagation(); bookRoute(r); }}
                  style={{ fontSize: 11, background: selectedRoute === i ? '#0e7490' : 'white', color: selectedRoute === i ? 'white' : '#0e7490', border: `1px solid ${selectedRoute === i ? '#0e7490' : '#bae6fd'}`, padding: '6px 12px', borderRadius: 20, fontWeight: 600, cursor: 'pointer' }}
                >
                  {selectedRoute === i ? 'Book →' : 'Select'}
                </motion.button>
              </div>
            </motion.div>
          ))}
        </motion.div>

      <div style={{ marginTop: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Maritime Route Visualization • Real Coordinates: Hay Point [-21.28,149.30] → Paradip [20.26,86.65] • Vizag Lighterage [17.68,83.21]</span>
          <span style={{ fontSize: 10, background: '#f0f9ff', color: '#0e7490', padding: '4px 8px', borderRadius: 10, border: '1px solid #bae6fd' }}>Interactive • Click markers for details</span>
        </div>
        <RouteMap origin={originPort} destination={destPort} />
      </div>

      <div className="summary-grid" style={{ marginTop: 16 }}>
        {[
          { label: 'SHORTEST DISTANCE', value: '4950 NM', desc: 'Via Vizag • Capesize • 14.5 knots', action: () => selectRoute(routes[1] || {}, 1) },
          { label: 'FASTEST TRANSIT', value: '12.5 days', desc: 'Capesize • 14.5 knots avg speed', action: () => selectRoute(routes[1] || {}, 1) },
          { label: 'LOWEST COST • RECOMMENDED', value: fmt(26.5, { decimals: 1 }) + '/ton • ' + fmt(1987500, { compact: true }) + ' total', desc: 'Panamax 80k DWT • Direct • Draft OK', action: () => selectRoute(routes[0] || {}, 0), highlight: true },
        ].map((card, i) => (
          <motion.div 
            key={i}
            whileHover={{ y: -2, boxShadow: '0 8px 20px rgba(0,0,0,0.08)' }}
            onClick={card.action}
            style={{ background: card.highlight ? '#f0f9ff' : 'white', border: `1px solid ${card.highlight ? '#bae6fd' : '#e2e8f0'}`, borderRadius: 12, padding: 14, cursor: 'pointer', transition: 'all 0.2s' }}
          >
            <div style={{ fontSize: 11, color: card.highlight ? '#0c4a6e' : '#64748b', fontWeight: 600 }}>{card.label}</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4, color: card.highlight ? '#0e7490' : '#0f172a' }}>{card.value}</div>
            <div style={{ fontSize: 11, color: '#0e7490', marginTop: 2 }}>{card.desc}</div>
            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 6 }}>Click to select →</div>
          </motion.div>
        ))}
      </div>

      {toast && <Toast message={toast} type="info" onClose={() => setToast(null)} />}
    </div>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// <div style={{ fontSize: 13, fontWeight: 600 }}>{r.distance_nm ?? '—'} NM</div>
