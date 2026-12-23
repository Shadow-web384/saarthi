'use client';
import { useEffect, useRef } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { EAST_COAST_PORTS, HAY_POINT } from '@/frontend/modules/dashboard/components/RouteMap';

/**
 * MapRouteOptimization — MapLibre route optimization map.
 * Fully offline: ocean, land outlines, ports, optimized route and vessel
 * all render from inline GeoJSON. No tiles or requests leave the app.
 *
 * Shows: optimized origin→destination route, port congestion colors,
 * draft/LOA popups, moving vessel, ETA total allowable time chip.
 */

// Optimized bulk route: Hay Point → Indian East Coast (via Indian Ocean)
const ROUTE_LONLAT: [number, number][] = [
  [149.30, -21.28], // Hay Point
  [146.0, -23.8],
  [140.0, -24.2],
  [133.0, -22.5],
  [125.0, -18.5],
  [116.0, -13.5],
  [107.0, -9.5],
  [99.0, -6.0],
  [94.0, -1.5],
  [91.0, 5.0],
  [89.5, 12.0],
  [87.6, 17.5],
  [86.65, 20.26],  // Paradip
];

// Simplified offline land outlines (no map tiles are loaded).
const LAND: [number, number][][] = [
  // India (rough outline)
  [[68.0,23.5],[69.5,27.0],[73.0,32.0],[74.5,35.0],[78.0,35.5],[80.0,30.0],[84.0,27.5],[88.0,27.5],[92.0,27.8],[96.0,28.5],[97.5,23.0],[95.0,20.0],[93.0,19.0],[94.5,17.5],[92.0,21.0],[89.0,22.0],[87.0,21.5],[85.0,19.5],[82.0,16.5],[80.0,13.0],[77.5,8.0],[75.5,11.5],[73.0,18.5],[72.5,21.0],[70.0,21.0],[68.0,23.5]],
  // Australia (rough outline)
  [[113.0,-22.0],[114.5,-30.0],[116.0,-34.5],[121.0,-34.5],[129.0,-32.0],[134.0,-33.5],[138.0,-35.5],[141.0,-38.0],[146.5,-39.0],[150.0,-37.0],[153.5,-28.0],[152.0,-24.0],[146.0,-19.0],[142.0,-11.0],[136.0,-12.5],[130.0,-11.5],[125.0,-14.0],[121.0,-19.0],[116.5,-20.5],[113.0,-22.0]],
  // Sri Lanka
  [[79.8,9.7],[80.2,9.5],[81.8,7.2],[81.5,6.2],[80.2,6.0],[79.8,8.0],[79.8,9.7]],
];

const congestionColor = (p: any) => {
  const s = String(p.status || '').toLowerCase();
  if (s.includes('congest')) return '#dc2626';
  if (s.includes('medium')) return '#f59e0b';
  return '#16a34a';
};

export default function MapRouteOptimization({ origin, destination, transitDays, allowableDays, deadline, height = 420, compact = false }: {
  origin?: string;
  destination?: string;
  transitDays?: number;
  allowableDays?: number;
  deadline?: string;
  height?: number;
  compact?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    let vesselTimer: any = null;

    const init = async () => {
      try {
        const maplibregl = await import('maplibre-gl');
        if (maplibregl.setWorkerUrl) maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = new maplibregl.Map({
          container: containerRef.current,
          style: {
            version: 8,
            glyphs: undefined as any,
            sources: {
              land: {
                type: 'geojson',
                data: {
                  type: 'FeatureCollection',
                  features: LAND.map(ring => ({
                    type: 'Feature',
                    properties: {},
                    geometry: { type: 'Polygon', coordinates: [ring] },
                  })),
                },
              },
              route: {
                type: 'geojson',
                data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ROUTE_LONLAT } },
              },
              ports: {
                type: 'geojson',
                data: {
                  type: 'FeatureCollection',
                  features: EAST_COAST_PORTS.map(p => ({
                    type: 'Feature',
                    properties: { name: p.name, draft: p.draft, max_dwt: p.max_dwt, berths: p.berths, waiting_hours: p.waiting_hours, congestion_days: p.congestion_days, status: p.status, cargo: (p.cargo || []).join(', '), loa: p.loa, remark: p.remark },
                    geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
                  })),
                },
              },
              vessel: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            },
            layers: [
              { id: 'ocean-bg', type: 'background', paint: { 'background-color': '#bae6fd' } },
              { id: 'land-fill', type: 'fill', source: 'land', paint: { 'fill-color': '#e2e8f0', 'fill-opacity': 0.95 } },
              { id: 'land-outline', type: 'line', source: 'land', paint: { 'line-color': '#94a3b8', 'line-width': 1 } },
              { id: 'route-line', type: 'line', source: 'route', paint: { 'line-color': '#0e7490', 'line-width': 3, 'line-dasharray': [2, 1.5] } },
              {
                id: 'ports-circle',
                type: 'circle',
                source: 'ports',
                paint: {
                  'circle-radius': 8,
                  'circle-color': ['match', ['get', 'status'], 'Good', '#16a34a', 'Medium', '#f59e0b', '#dc2626'],
                  'circle-stroke-width': 2,
                  'circle-stroke-color': '#fff',
                },
              },
              { id: 'vessel-dot', type: 'circle', source: 'vessel', paint: { 'circle-radius': 6, 'circle-color': '#0f172a', 'circle-stroke-width': 2, 'circle-stroke-color': '#06b6d4' } },
            ],
          } as any,
          center: [118, -4],
          zoom: 2.9,
          attributionControl: { compact: true } as any,
        });

        mapRef.current = map;

        map.on('load', () => {
          if (cancelled) return;

          // Origin / destination labels (DOM markers — work offline too)
          const mk = (label: string, color: string, coords: [number, number]) => {
            const el = document.createElement('div');
            el.style.cssText = `display:flex;align-items:center;gap:4px;background:${color};color:#fff;font:700 9px/1 system-ui,sans-serif;padding:4px 8px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.25);white-space:nowrap;pointer-events:none;`;
            el.textContent = label;
            new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(coords).addTo(map);
          };
          mk('🇦🇺 Hay Point (ORIGIN)', '#0f172a', [149.30, -21.28]);
          const destPort = EAST_COAST_PORTS.find(p => (destination || '').includes(p.name));
          const destCoord: [number, number] = destPort ? [destPort.lon, destPort.lat] : [86.65, 20.26];
          mk('🇮🇳 ' + (destPort ? destPort.name : 'Paradip') + ' (DISCHARGE)', '#0e7490', destCoord);

          // Port congestion popups
          map.on('click', 'ports-circle', (e: any) => {
            const f: any = e.features?.[0];
            if (!f) return;
            const p = f.properties;
            new maplibregl.Popup({ offset: 10, maxWidth: '240px' })
              .setLngLat(f.geometry.coordinates)
              .setHTML(
                `<div style="font:12px system-ui,sans-serif;min-width:170px">
                   <div style="font-weight:800;font-size:13px;color:#0f172a">${p.name}, India</div>
                   <div style="color:#64748b;font-size:11px;margin-top:4px">
                     Draft <b>${p.draft}m</b> • Max ${(p.max_dwt / 1000)}k DWT • LOA ${p.loa}m<br>
                     Berths ${p.berths} • Waiting ${p.waiting_hours}h • Congestion ${p.congestion_days}d<br>
                     Cargo: ${p.cargo}<br><span style="color:#94a3b8">${p.remark}</span>
                   </div>
                 </div>`
              )
              .addTo(map);
          });

          // Vessel animation — updates the GeoJSON source directly,
          // so NO React re-renders happen while the ship sails.
          const segs: number[] = [];
          let total = 0;
          for (let i = 0; i < ROUTE_LONLAT.length - 1; i++) {
            const d = Math.hypot(ROUTE_LONLAT[i + 1][0] - ROUTE_LONLAT[i][0], (ROUTE_LONLAT[i + 1][1] - ROUTE_LONLAT[i][1]) * 0.9);
            segs.push(d); total += d;
          }
          const pointAt = (t: number): [number, number] => {
            let dist = t * total;
            for (let i = 0; i < segs.length; i++) {
              if (dist <= segs[i]) {
                const k = segs[i] === 0 ? 0 : dist / segs[i];
                return [
                  ROUTE_LONLAT[i][0] + (ROUTE_LONLAT[i + 1][0] - ROUTE_LONLAT[i][0]) * k,
                  ROUTE_LONLAT[i][1] + (ROUTE_LONLAT[i + 1][1] - ROUTE_LONLAT[i][1]) * k,
                ];
              }
              dist -= segs[i];
            }
            return ROUTE_LONLAT[ROUTE_LONLAT.length - 1];
          };
          let t = 0;
          vesselTimer = window.setInterval(() => {
            t = (t + 0.0022) % 1;
            const src = map.getSource('vessel') as any;
            if (src) src.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: pointAt(t) } }] });
          }, 130);
        });

        // Tile errors (offline) are fine — the schematic map keeps working.
        map.on('error', () => {});
      } catch {
        // MapLibre failed to load — container keeps its gradient placeholder.
      }
    };

    init();
    return () => {
      cancelled = true;
      if (vesselTimer) window.clearInterval(vesselTimer);
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destination]);

  const etaDate = transitDays ? new Date(Date.now() + transitDays * 86400000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : null;

  return (
    <div style={{ position: 'relative', height, borderRadius: 16, overflow: 'hidden', border: '1px solid #bae6fd', background: 'linear-gradient(180deg,#e0f2fe,#bae6fd)' }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      {/* Top chips — free/offline + ETA total allowable time */}
      <div style={{ position: 'absolute', top: 10, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', zIndex: 5, pointerEvents: 'none' }}>
        <span style={{ background: 'rgba(255,255,255,0.96)', border: '1px solid #e2e8f0', borderRadius: 999, padding: '5px 11px', fontSize: 9, fontWeight: 800, color: '#0e7490', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
          LIVE SEA ROUTE MAP
        </span>
        {transitDays != null && (
          <span style={{ background: 'rgba(255,255,255,0.96)', border: '1px solid #bae6fd', borderRadius: 999, padding: '5px 11px', fontSize: 9, fontWeight: 800, color: '#0c4a6e', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
            🧭 OPTIMIZED ROUTE • ETA {etaDate || '—'} • ALLOWABLE {allowableDays ?? '15'}D
          </span>
        )}
      </div>
      {/* Congestion legend */}
      <div style={{ position: 'absolute', bottom: compact ? 14 : 20, left: 10, zIndex: 5, background: 'rgba(255,255,255,0.96)', border: '1px solid #e2e8f0', borderRadius: 10, padding: '6px 10px', display: 'flex', gap: 8, fontSize: 8, fontWeight: 700, color: '#475569', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a' }} />LOW</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: '#f59e0b' }} />MEDIUM</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: '#dc2626' }} />HIGH</span>
      </div>
      {/* Origin/destination mini bar */}
      <div style={{ position: 'absolute', bottom: compact ? 14 : 20, right: 10, zIndex: 5, background: 'rgba(255,255,255,0.96)', border: '1px solid #e2e8f0', borderRadius: 10, padding: '6px 10px', fontSize: 9, fontWeight: 700, color: '#0f172a', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', maxWidth: 260 }}>
        {origin?.split(',')[0] || 'Hay Point'} → {destination ? destination.split('•')[0].trim().split(',')[0] : 'Paradip'}
      </div>
    </div>
  );
}
