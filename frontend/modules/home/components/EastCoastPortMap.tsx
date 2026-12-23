'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// ---------------------------------------------------------------------------
// East Coast Port Intelligence — REAL map of India (Natural Earth 50m,
// equirect-projected, fully offline inline SVG — no tiles, no API key).
// Ports sit at true lat/lon. Clicking a port opens a LARGE floating window
// on whichever side of the point has MORE room to the website's edge; the
// window morphs to fit that space. No port name ever covers another —
// labels are assigned non-colliding sides, and while a window is open the
// other labels dim so nothing reads on top of anything.
// ---------------------------------------------------------------------------

type Congestion = 'LOW' | 'MEDIUM' | 'HIGH';
type ShipClass = 'Handysize' | 'Supramax' | 'Panamax' | 'Capesize';

interface Port {
  id: string; name: string; state: string;
  left: number; top: number;                       // true-projection coords in viewBox space (100 × 110.3)
  ly: number;                                      // label pill vertical center (stage %) — collision-free column
  maxDraft: number; berthFit: number; congestion: Congestion;
  cargo: string; facts: string[]; image: string; vessels: ShipClass[];
}

interface Ship {
  cls: ShipClass; dwt: string; draft: string; capacity: string;
  bestFor: string; color: string; portsCount: number; image: string;
}

const INDIA_PATHS = [
  `M2.2,47.2L4.0,46.8L4.2,45.6L6.8,45.7L7.6,46.1L9.8,45.2L10.6,45.8L11.7,45.3L11.4,44.6L11.7,44.2L10.4,41.6L10.4,40.8L9.1,40.6L8.6,39.9L8.7,37.8L6.6,37.0L6.7,35.6L8.7,33.1L9.6,32.4L10.3,32.7L10.8,33.6L14.4,32.7L15.9,29.9L17.8,28.9L19.3,25.7L20.8,25.1L21.2,24.7L21.1,23.9L22.5,22.3L23.5,21.8L23.1,21.3L23.2,19.0L25.7,17.6L25.4,17.1L23.6,16.6L23.6,15.7L22.5,15.7L22.4,14.9L21.4,14.2L21.9,13.1L21.3,12.3L22.2,11.5L21.1,11.0L21.3,10.5L20.7,10.0L21.3,9.0L22.4,8.6L27.0,9.5L28.1,8.9L29.9,8.7L31.3,7.8L31.4,7.4L33.9,6.0L34.7,6.1L34.6,6.9L35.6,9.2L36.7,9.5L37.7,10.2L36.9,11.3L37.2,13.1L38.3,14.2L38.6,16.6L37.6,17.1L36.8,16.3L35.8,16.5L36.2,17.6L37.0,18.5L36.8,19.3L37.2,19.7L37.0,20.8L38.2,20.5L39.5,21.9L40.4,22.0L41.6,22.7L41.7,23.4L44.4,24.6L44.4,24.9L43.9,25.0L42.4,26.4L41.3,29.4L42.5,30.4L43.0,30.2L45.0,31.3L47.2,33.0L47.8,32.9L49.2,33.7L49.9,33.7L50.1,34.2L51.9,34.8L52.5,34.4L53.7,34.7L54.6,34.3L56.3,35.0L56.5,35.9L58.2,36.9L59.7,36.7L60.2,37.5L60.9,37.3L63.2,38.1L64.2,37.6L65.1,38.3L67.4,38.2L68.0,37.0L67.4,35.6L67.9,32.7L69.3,32.2L70.1,32.5L70.2,33.0L69.9,34.2L70.4,34.9L69.9,35.4L70.3,36.2L71.2,36.7L71.8,36.6L73.2,37.1L74.4,36.9L75.2,36.4L76.4,36.9L80.6,36.6L80.8,36.4L80.6,35.7L80.9,35.0L80.6,34.5L79.7,34.5L79.3,34.1L79.4,33.4L80.5,33.5L82.4,33.0L82.9,32.6L82.9,32.0L84.0,31.4L84.7,30.3L86.4,29.9L89.2,27.9L89.7,28.4L91.7,28.9L92.2,28.3L93.9,27.4L94.5,28.1L94.9,28.1L94.2,28.7L94.2,29.3L95.2,28.8L95.7,29.8L94.7,31.1L95.7,30.9L97.3,31.2L98.1,31.8L98.2,32.6L96.6,34.0L97.4,35.7L95.9,34.9L94.0,35.3L93.4,35.9L90.9,37.5L90.6,38.4L90.9,39.5L89.1,42.0L89.0,42.4L89.5,43.0L87.6,47.1L85.0,46.4L85.2,47.8L85.1,49.7L84.9,50.1L84.4,50.1L84.1,51.2L84.4,52.9L83.6,53.8L83.0,53.3L82.5,53.8L81.4,47.8L80.4,47.8L80.4,48.4L79.8,49.2L79.8,50.0L79.3,50.3L78.7,49.5L78.3,49.8L77.8,48.1L78.1,46.9L78.5,46.3L80.2,46.0L80.4,45.4L80.9,45.2L81.3,43.6L82.0,43.7L82.1,43.3L80.8,42.5L75.5,42.1L73.4,39.8L72.9,38.8L72.5,39.6L71.9,39.6L71.3,39.2L70.8,38.1L70.5,38.3L70.6,38.7L70.2,38.7L68.7,37.6L68.9,38.3L67.9,39.3L67.7,40.0L69.1,41.2L70.0,41.4L70.6,42.2L70.1,42.5L68.9,42.5L68.5,43.6L67.9,43.4L67.5,44.4L67.9,45.0L69.8,45.7L69.3,47.8L69.9,48.7L69.8,49.3L70.5,49.5L70.2,50.1L70.9,52.8L70.8,54.0L70.6,54.0L70.9,55.0L70.4,55.0L70.3,54.6L69.9,55.2L69.9,53.7L69.5,53.3L69.4,54.9L68.9,55.1L68.4,54.6L68.3,55.1L67.8,55.0L67.6,54.8L68.1,53.2L67.2,52.4L67.3,52.8L68.0,53.3L67.3,54.4L66.4,55.0L64.5,55.5L63.7,56.4L64.1,58.3L63.3,59.7L62.1,60.8L61.7,60.6L61.9,60.9L61.6,61.2L59.5,61.9L59.2,61.9L59.4,61.7L59.2,61.2L58.4,61.7L58.2,62.2L58.8,61.9L59.0,62.1L56.8,63.9L54.6,66.8L53.1,67.6L51.6,69.3L48.9,71.1L48.5,73.0L46.9,73.8L45.3,73.8L44.3,75.8L43.2,75.3L42.1,76.0L41.3,78.2L41.7,80.3L41.5,81.3L42.1,83.8L41.6,83.0L41.3,83.4L42.2,84.3L41.9,86.7L40.7,89.1L40.4,91.1L40.1,91.5L40.5,91.4L40.6,91.9L40.6,95.0L38.9,95.3L37.6,97.7L37.9,98.5L39.2,99.0L37.8,98.8L35.9,99.3L35.2,100.1L34.7,101.9L33.0,103.0L31.5,102.1L29.8,100.0L29.0,98.1L28.8,96.4L29.1,96.8L29.2,97.8L29.5,97.8L29.1,96.4L28.6,95.9L27.1,91.4L25.3,88.9L24.5,87.1L22.6,80.3L21.2,78.2L20.7,77.1L21.2,77.1L20.6,76.5L20.8,76.2L20.3,76.0L19.2,73.3L18.6,69.2L17.7,65.6L18.1,64.3L18.0,63.8L17.5,64.4L17.4,64.1L17.5,63.3L18.1,63.4L17.4,63.1L17.0,61.4L17.7,58.4L17.5,56.9L17.1,56.6L16.9,56.0L17.2,55.6L16.8,55.6L18.5,54.6L16.6,54.8L17.1,53.8L16.5,53.8L16.6,53.2L17.5,52.9L15.4,52.8L15.8,53.1L15.7,53.4L14.9,54.4L15.5,54.7L15.6,55.4L14.9,56.7L11.6,58.2L9.8,57.8L8.3,56.6L4.8,52.7L5.1,52.2L5.8,52.7L8.8,51.7L9.9,50.2L9.8,49.9L9.3,50.4L8.6,50.4L7.1,51.1L5.7,50.7L3.8,49.5L3.0,48.2L4.2,47.2L2.4,48.1Z`,
  `M83.0,90.7L82.3,89.5L82.8,88.4L83.2,88.3L83.0,86.3L83.6,83.8L84.1,83.6L84.1,84.7L83.5,85.8L83.8,87.2L83.4,87.6Z`
];

const img = {
  paradip: '/ports/paradip.jpg',
  kakinada: '/ports/kakinada.jpg',
  chennai: '/ports/chennai.jpg',
  vizag: '/ports/vizag.jpg',
  kolkata: '/ports/kolkata.jpg',
  handy: '/ships/handy.jpg',
  supra: '/ships/supra.jpg',
  panamax: '/ships/panamax.jpg',
  capesize: '/ships/capesize.jpg',
};

const SHIPS: Ship[] = [
  { cls: 'Handysize', dwt: '~32,000 DWT', draft: '10 m', capacity: '5 holds / grabs', bestFor: 'short-haul regional parcels', color: '#0e7490', portsCount: 8, image: img.handy },
  { cls: 'Supramax', dwt: '~58,000 DWT', draft: '12 m', capacity: '5 holds + 4 cranes', bestFor: 'coal, grain & mineral loops', color: '#0891b2', portsCount: 6, image: img.supra },
  { cls: 'Panamax', dwt: '~80,000 DWT', draft: '14 m', capacity: '7 holds', bestFor: 'large coal / iron-ore exports', color: '#d97706', portsCount: 4, image: img.panamax },
  { cls: 'Capesize', dwt: '~180,000 DWT', draft: '17 m', capacity: '9 holds, gearless', bestFor: 'deep-sea ore & coal runs', color: '#dc2626', portsCount: 2, image: img.capesize },
];

// Labels assigned so none ever overlaps another, at true geographic positions.
const PORTS: Port[] = [
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', left: 69.4, top: 46.9, ly: 42.5, maxDraft: 9, berthFit: 58, congestion: 'HIGH', cargo: 'Containers, break-bulk, project cargo', facts: ['Riverine port — tidal draft windows apply', 'Gateway to the eastern hinterland & Nepal/Bhutan', 'Oldest operating port in India'], image: img.kolkata, vessels: ['Handysize'] },
  { id: 'haldia', name: 'Haldia', state: 'West Bengal', left: 70.3, top: 50.4, ly: 47.5, maxDraft: 10, berthFit: 62, congestion: 'MEDIUM', cargo: 'POL, chemicals, coal, iron ore', facts: ['Dock complex downstream of Kolkata', 'Petrochemical & refinery cluster alongside', 'Draft-restricted: handy-max tonnage only'], image: img.kolkata, vessels: ['Handysize'] },
  { id: 'paradip', name: 'Paradip', state: 'Odisha', left: 69.4, top: 54.3, ly: 52.5, maxDraft: 17.5, berthFit: 96, congestion: 'MEDIUM', cargo: 'Iron ore, coal, POL, containers', facts: ['Deepest all-weather major port on the coast', '17.5 m channel — one of only two Cape-capable ports', 'Dry bulk export hub for the Odisha mining belt'], image: img.paradip, vessels: ['Handysize', 'Supramax', 'Panamax', 'Capesize'] },
  { id: 'vizag', name: 'Visakhapatnam', state: 'Andhra Pradesh', left: 58.4, top: 62.5, ly: 57.5, maxDraft: 16.5, berthFit: 93, congestion: 'MEDIUM', cargo: 'Iron ore, coal, crude, containers', facts: ['Natural deep-water harbour between hills', 'Gangavaram satellite port upstream', 'Eastern Naval Command base'], image: img.vizag, vessels: ['Handysize', 'Supramax', 'Panamax', 'Capesize'] },
  { id: 'kakinada', name: 'Kakinada', state: 'Andhra Pradesh', left: 56.0, top: 64.8, ly: 62.5, maxDraft: 13, berthFit: 78, congestion: 'LOW', cargo: 'Fertilizers, agri products, edible oil', facts: ['Anchorage + deep-water port complex', 'Godavari delta agri export gateway', 'Growing offshore energy support base'], image: img.kakinada, vessels: ['Handysize', 'Supramax'] },
  { id: 'ennore', name: 'Ennore', state: 'Tamil Nadu', left: 41.9, top: 76.9, ly: 69.7, maxDraft: 15, berthFit: 80, congestion: 'LOW', cargo: 'Coal (thermal), LNG, POL', facts: ['India’s first corporatised major port', 'Dedicated coal berths feeding TN power plants', 'Fastest turnaround on the south coast'], image: img.chennai, vessels: ['Handysize', 'Supramax', 'Panamax'] },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', left: 42.5, top: 80.6, ly: 74.7, maxDraft: 14, berthFit: 84, congestion: 'HIGH', cargo: 'Containers, automobiles, project cargo', facts: ['Oldest major port on the coast (1881)', 'Artificial harbour — monsoon downtime risk', 'Auto export hub for the Chennai corridor'], image: img.chennai, vessels: ['Handysize', 'Supramax', 'Panamax'] },
  { id: 'tuticorin', name: 'Tuticorin (V.O.C.)', state: 'Tamil Nadu', left: 40.2, top: 91.1, ly: 82.6, maxDraft: 12.8, berthFit: 74, congestion: 'MEDIUM', cargo: 'Containers, coal, salt, bulk cement', facts: ['Southern gateway — Colombo transshipment catchment', 'Major salt & cement bulk exports', 'Green hydrogen pilots under development'], image: img.kakinada, vessels: ['Handysize', 'Supramax'] },
];

const congColor: Record<Congestion, string> = { LOW: '#16a34a', MEDIUM: '#d97706', HIGH: '#dc2626' };

interface Placement { side: 'left' | 'right'; left: number; top: number; width: number; maxH: number }

function Img({ src, alt, style }: { src: string; alt: string; style?: React.CSSProperties }) {
  return <img src={src} alt={alt} loading="lazy" style={style}
    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />;
}

export default function EastCoastPortMap() {
  const [active, setActive] = useState<Port | null>(null);
  const [hov, setHov] = useState<string | null>(null);
  const [place, setPlace] = useState<Placement | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Resolve the floating window: opens on whichever side of the point has
  // MORE distance to the website (viewport) edge; width morphs to that room,
  // height clamps inside the section, vertically centered on the point.
  const resolve = useCallback((p: Port) => {
    const wrap = wrapRef.current, stage = stageRef.current;
    if (!wrap || !stage) return;
    const wr = wrap.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const mx = (sr.left - wr.left) + (p.left / 100) * sr.width;
    const my = (sr.top - wr.top) + (p.top / 110.3) * sr.height;
    const vwX = wr.left + mx;                 // point's distance from the website's left edge
    const vw = window.innerWidth;
    const roomRight = vw - vwX - 24;          // distance to the website's right edge
    const roomLeft = vwX - 24;
    const side: 'left' | 'right' = roomRight >= roomLeft ? 'right' : 'left';
    const vwRoom = Math.max(roomRight, roomLeft);
    const wrapRoom = side === 'right' ? wr.width - mx - 42 : mx - 42;
    const width = Math.round(Math.max(300, Math.min(560, vwRoom, wrapRoom)));
    const maxH = Math.round(Math.min(600, wr.height - 28));
    const top = Math.round(Math.min(Math.max(my - maxH / 2, 14), Math.max(14, wr.height - maxH - 14)));
    const left = side === 'right' ? Math.round(mx + 20) : Math.round(mx - 20 - width);
    setPlace({ side, left, top, width, maxH });
  }, []);

  const open = (p: Port) => {
    if (active?.id === p.id) { setActive(null); setPlace(null); return; }
    setActive(p);
    // resolve after state paints (refs are stable; measure immediately).
    requestAnimationFrame(() => resolve(p));
  };

  // Keep the window fitted if the viewport resizes while open.
  useEffect(() => {
    if (!active) return;
    const onR = () => resolve(active);
    window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, [active, resolve]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setActive(null); setPlace(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeShips = active ? SHIPS.filter((s) => active.vessels.includes(s.cls)) : [];

  return (
    <div className="ecpm glass soft" ref={wrapRef} style={{ padding: '44px 40px', position: 'relative' }}>
      <div className="center" style={{ marginBottom: 26, position: 'relative', zIndex: 2 }}>
        <div className="kicker rv">PORT INTELLIGENCE • FRIEND&apos;S IDEA, OUR EXECUTION</div>
        <h2 className="big rv" style={{ '--d': '.06s' } as any}>East Coast Port Intelligence</h2>
        <p className="rv" style={{ '--d': '.12s', color: '#64748b', marginTop: 10, fontSize: 14 } as any}>
          Click a port on the real map — a window opens on its roomier side with full port & vessel intel.
        </p>
      </div>

      <div className={`ecpm-stage${active ? ' has-active' : ''}`} ref={stageRef} aria-label="Map of India with 8 East Coast ports">
        <div className="ecpm-waves" aria-hidden="true"><span className="w1" /><span className="w2" /><span className="w3" /></div>

        <svg viewBox="0 0 100 110.3" className="ecpm-map" role="img" aria-label="Real map of India">
          <defs>
            <linearGradient id="landG2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#eaf3fa" />
            </linearGradient>
            <linearGradient id="seaG2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#cfe4f2" />
              <stop offset="1" stopColor="#bddcee" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="100" height="110.3" fill="url(#seaG2)" />
          <g stroke="#ffffff" strokeOpacity="0.55" fill="none" strokeWidth="0.3" className="ecpm-sealines">
            <path d="M84 38 Q 88 37.5 92 38 T 100 38" />
            <path d="M88 52 Q 92 51.5 96 52 T 104 52" />
            <path d="M52 92 Q 58 91 64 92 T 76 92" />
            <path d="M58 100 Q 64 99 70 100 T 82 100" />
            <path d="M8 70 Q 14 69 20 70 T 32 70" />
            <path d="M4 86 Q 10 85 16 86 T 28 86" />
          </g>
          {INDIA_PATHS.map((d, i) => (
            <path key={i} className="ecpm-land" fill="url(#landG2)" stroke="#8fb8cf" strokeWidth="0.45" fillRule="evenodd" d={d} />
          ))}
          <text x="78" y="58" fontSize="3" fill="#5b87a5" fontStyle="italic" letterSpacing="0.08em">Bay of Bengal</text>
          <text x="4" y="62" fontSize="3" fill="#5b87a5" fontStyle="italic" letterSpacing="0.08em">Arabian Sea</text>
          <text x="57" y="106" fontSize="3" fill="#5b87a5" fontStyle="italic" letterSpacing="0.08em">Indian Ocean</text>
        </svg>

        {/* leader lines: from each fixed-column label to its true dot */}
        <svg className="ecpm-leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {PORTS.map((p) => {
            const dy = p.top / 110.3 * 100;
            const elbow = 34.2; // horizontal stub out of the pill, then angle to the dot
            return (
              <polyline key={p.id}
                points={`32.5,${p.ly} ${elbow},${p.ly} ${elbow},${dy.toFixed(2)} ${p.left},${dy.toFixed(2)}`}
                fill="none"
                className={active?.id === p.id || hov === p.id ? 'hot' : ''} />
            );
          })}
        </svg>

        {PORTS.map((p) => (
          <button
            key={p.id}
            className={`ecpm-port ${p.congestion.toLowerCase()} ${active?.id === p.id ? 'active' : ''} ${hov === p.id ? 'hov' : ''}`}
            style={{ left: `${p.left}%`, top: `${(p.top / 110.3 * 100).toFixed(2)}%` }}
            onClick={() => open(p)}
            onMouseEnter={() => setHov(p.id)}
            onMouseLeave={() => setHov(null)}
            aria-label={`Port of ${p.name}`}
          >
            <span className="ring" />
            <span className="dot" />
          </button>
        ))}

        {/* horizontal name pills — fixed column, stacked with guaranteed gaps; never overlap dots or each other */}
        {PORTS.map((p) => (
          <button
            key={p.id}
            className={`ecpm-plbl ${active?.id === p.id ? 'active' : ''} ${hov === p.id ? 'hov' : ''}`}
            style={{ left: '32.5%', top: `${p.ly}%` }}
            onClick={() => open(p)}
            onMouseEnter={() => setHov(p.id)}
            onMouseLeave={() => setHov(null)}
          >
            {p.name}
          </button>
        ))}

        {!active && (
          <div className="ecpm-hint" aria-hidden="true">
            <span className="pingdot" /> Click any port dot — intel opens on its roomier side
          </div>
        )}
      </div>

      {/* ---------- LARGE FLOATING WINDOW (outside the map, never clipped) ---------- */}
      {active && place && (
        <div
          className={`pwin side-${place.side}`}
          style={{ left: place.left, top: place.top, width: place.width, maxHeight: place.maxH }}
          role="dialog" aria-label={`${active.name} port intelligence`}
        >
          <div className="pwin-card" key={active.id}>
            <div className="pwin-hero">
              <Img src={active.image} alt={`${active.name} port (stock photo)`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              <div className="pwin-hero-ov" />
              <button className="pwin-close" onClick={() => { setActive(null); setPlace(null); }} aria-label="Close">✕</button>
              <div className="pwin-hero-txt">
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.16em', color: '#7dd3fc' }}>{active.state.toUpperCase()} • EAST COAST</div>
                <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>Port of {active.name}</div>
              </div>
            </div>

            <div className="pwin-body">
              <div className="pwin-stats">
                <div><span>Max draft</span><b>{active.maxDraft} m</b></div>
                <div><span>Berth fit</span><b>{active.berthFit}%</b></div>
                <div>
                  <span>Congestion</span>
                  <b style={{ color: congColor[active.congestion], display: 'flex', alignItems: 'center', gap: 5 }}>
                    <i className="pwin-pulse" style={{ background: congColor[active.congestion] }} />
                    {active.congestion}
                  </b>
                </div>
              </div>

              <div className="pwin-block"><span className="lb">Primary cargo</span><p>{active.cargo}</p></div>
              <div className="pwin-block">
                <span className="lb">Port intelligence</span>
                <ul>{active.facts.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
              <div className="pwin-block">
                <span className="lb">Ships calling this port ({activeShips.length})</span>
                <div className="pwin-ships">
                  {activeShips.map((s) => (
                    <div key={s.cls} className="pwin-ship">
                      <div className="thumb"><Img src={s.image} alt={`${s.cls} bulk carrier (stock photo)`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <b style={{ fontSize: 14.5 }}>{s.cls}</b>
                          <span className="tag" style={{ borderColor: s.color + '55', color: s.color }}>{s.dwt}</span>
                          <span className="tag">draft {s.draft}</span>
                          <span className="tag">{s.portsCount}/8 ports</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{s.capacity} • Best for: {s.bestFor}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="ecpm-footer-row">
        <div className="ecpm-legend">
          <span><i className="lg low" /> Low</span>
          <span><i className="lg med" /> Medium</span>
          <span><i className="lg high" /> High congestion</span>
        </div>
        <div className="ecpm-classes" aria-label="Vessel classes and their East Coast reach">
          {SHIPS.map((s) => (
            <div key={s.cls} className="ecpm-classpill" style={{ borderColor: s.color + '44' }}>
              <i style={{ background: s.color }} />
              <b>{s.cls}</b>
              <span>{s.dwt}</span>
              <em>{s.portsCount}/8 ports</em>
            </div>
          ))}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .ecpm-stage{position:relative;width:100%;max-width:660px;margin:0 auto;border-radius:24px;overflow:hidden;border:1px solid rgba(15,23,42,.08);background:linear-gradient(180deg,#d3e7f5,#c3def0);box-shadow:inset 0 0 60px rgba(14,116,144,.08);aspect-ratio:100/110.3}
        .ecpm-map{position:absolute;inset:0;width:100%;height:100%}
        .ecpm-land{filter:drop-shadow(0 3px 8px rgba(4,30,51,.20))}
        .ecpm-sealines path{stroke-dasharray:1.5 2.5;animation:ecpmDash 9s linear infinite}
        @keyframes ecpmDash{to{stroke-dashoffset:-32}}
        .ecpm-waves span{position:absolute;left:-10%;width:120%;height:56px;pointer-events:none;opacity:.5;z-index:2;background-repeat:repeat-x;background-size:340px 56px;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 340 64'%3E%3Cpath d='M0 40 Q 42 26 85 40 T 170 40 T 255 40 T 340 40' fill='none' stroke='%23ffffff' stroke-opacity='.8' stroke-width='5'/%3E%3C/svg%3E")}
        .ecpm-waves .w1{bottom:5%;animation:ecpmWave 11s linear infinite}
        .ecpm-waves .w2{bottom:9%;opacity:.32;animation:ecpmWave 17s linear infinite reverse}
        .ecpm-waves .w3{bottom:2%;opacity:.22;animation:ecpmWave 23s linear infinite}
        @keyframes ecpmWave{from{transform:translateX(0)}to{transform:translateX(340px)}}
        .ecpm-port{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;background:none;border:none;padding:8px;z-index:5;cursor:pointer;transition:opacity .35s}
        .ecpm-port .dot{position:relative;width:12px;height:12px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(4,30,51,.35);transition:transform .4s cubic-bezier(.22,1,.36,1)}
        .ecpm-port.low .dot{background:#16a34a}.ecpm-port.medium .dot{background:#d97706}.ecpm-port.high .dot{background:#dc2626}
        .ecpm-port .ring{position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;border:2px solid rgba(14,116,144,.55);animation:ecpmPing 2.4s ease-out infinite}
        @keyframes ecpmPing{0%{transform:scale(.7);opacity:.9}70%{transform:scale(2.6);opacity:0}100%{opacity:0}}
        .ecpm-port:hover .dot,.ecpm-port.hov .dot,.ecpm-port.active .dot{transform:scale(1.45)}
        .ecpm-port:hover,.ecpm-port.hov{z-index:7}.ecpm-port.active{z-index:8}
        .ecpm-stage.has-active .ecpm-port:not(.active),.ecpm-stage.has-active .ecpm-plbl:not(.active){opacity:.38}
        .ecpm-leaders{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none}
        .ecpm-leaders polyline{stroke:rgba(4,30,51,.4);stroke-dasharray:2 1.6;vector-effect:non-scaling-stroke;stroke-width:1.2px;transition:.3s;stroke-linejoin:round}
        .ecpm-leaders polyline.hot{stroke:#0e7490;stroke-dasharray:none;stroke-width:1.6px}
        .ecpm-plbl{position:absolute;transform:translate(-100%,-50%);z-index:5;font-size:11px;font-weight:700;color:#0f172a;background:rgba(255,255,255,.92);border:1px solid rgba(15,23,42,.1);padding:3px 10px;border-radius:999px;box-shadow:0 6px 14px rgba(4,30,51,.14);white-space:nowrap;cursor:pointer;transition:background .35s,color .35s,opacity .35s,transform .35s}
        .ecpm-plbl:hover,.ecpm-plbl.hov,.ecpm-plbl.active{background:#0e7490;color:#fff;border-color:#0e7490;transform:translate(-100%,-50%) scale(1.06)}
        .ecpm-stage.has-active .ecpm-leaders polyline:not(.hot){opacity:.3}
        .ecpm-hint{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;color:#0c4a6e;background:rgba(255,255,255,.9);border:1px solid rgba(14,116,144,.2);border-radius:999px;padding:7px 16px;z-index:4;box-shadow:0 8px 18px rgba(4,30,51,.12);white-space:nowrap}
        .ecpm-hint .pingdot{width:8px;height:8px;border-radius:50%;background:#0e7490;animation:ecpmPing 1.8s ease-out infinite}
        /* ---------- floating intel window ---------- */
        .pwin{position:absolute;z-index:30}
        .pwin-card{display:flex;flex-direction:column;max-height:inherit;border-radius:20px;overflow:hidden;background:#fff;border:1px solid rgba(15,23,42,.12);box-shadow:0 32px 70px rgba(4,30,51,.38);animation:pwinMorph .5s cubic-bezier(.22,1,.36,1)}
        @keyframes pwinMorph{from{opacity:0;transform:scale(.86) translateY(14px);border-radius:999px}60%{border-radius:28px}to{opacity:1;transform:none;border-radius:20px}}
        .pwin.side-left .pwin-card{transform-origin:right center}
        .pwin.side-right .pwin-card{transform-origin:left center}
        .pwin-hero{position:relative;height:150px;background:linear-gradient(135deg,#0e7490,#06b6d4);flex:none}
        .pwin-hero-ov{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,20,38,.05),rgba(4,20,38,.72))}
        .pwin-close{position:absolute;top:12px;right:12px;width:30px;height:30px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.16);color:#fff;font-size:13px;cursor:pointer;backdrop-filter:blur(6px);transition:.3s}
        .pwin-close:hover{background:rgba(255,255,255,.32)}
        .pwin-hero-txt{position:absolute;left:18px;bottom:14px;color:#fff}
        .pwin-body{padding:18px 20px 20px;overflow-y:auto}
        .pwin-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
        .pwin-stats>div{background:#f8fafc;border:1px solid rgba(15,23,42,.07);border-radius:14px;padding:11px 13px}
        .pwin-stats span{display:block;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#94a3b8}
        .pwin-stats b{display:block;font-size:17px;margin-top:3px;letter-spacing:-.01em}
        .pwin-pulse{width:7px;height:7px;border-radius:50%;display:inline-block;animation:ecpmPulse 1.8s ease-in-out infinite}
        @keyframes ecpmPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.8)}}
        .pwin-block{margin-top:15px}
        .pwin-block .lb{display:block;font-size:9.5px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#0e7490;margin-bottom:7px}
        .pwin-block p{font-size:13px;color:#475569;line-height:1.6;margin:0}
        .pwin-block ul{margin:0;padding-left:17px;font-size:12.5px;color:#475569;line-height:1.7}
        .pwin-ships{display:flex;flex-direction:column;gap:10px}
        .pwin-ship{display:flex;gap:12px;align-items:center;border:1px solid rgba(15,23,42,.08);border-radius:15px;padding:11px;background:#fbfdff;transition:.3s cubic-bezier(.22,1,.36,1)}
        .pwin-ship:hover{border-color:rgba(14,116,144,.3);transform:translateX(3px)}
        .pwin-ship .thumb{width:72px;height:54px;border-radius:10px;overflow:hidden;flex:none;background:linear-gradient(135deg,#e0f2fe,#f0f9ff)}
        .pwin-ship .tag{font-size:9.5px;font-weight:800;border:1px solid rgba(15,23,42,.14);border-radius:999px;padding:2px 8px;color:#475569;white-space:nowrap}
        .ecpm-footer-row{display:flex;flex-direction:column;gap:14px;max-width:660px;margin:18px auto 0}
        .ecpm-legend{display:flex;gap:16px;justify-content:center;font-size:10.5px;font-weight:700;color:#0c4a6e}
        .ecpm-legend span{display:flex;align-items:center}
        .ecpm-legend .lg{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;border:1.5px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.25)}
        .ecpm-legend .low{background:#16a34a}.ecpm-legend .med{background:#d97706}.ecpm-legend .high{background:#dc2626}
        .ecpm-classes{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
        .ecpm-classpill{display:flex;align-items:center;gap:8px;border:1px solid;border-radius:13px;background:#fff;padding:9px 12px;font-size:11.5px;color:#475569}
        .ecpm-classpill i{width:8px;height:8px;border-radius:50%;flex:none}
        .ecpm-classpill b{color:#0f172a}
        .ecpm-classpill em{margin-left:auto;font-style:normal;font-family:var(--mono);font-size:10px;color:#94a3b8}
        @media (max-width:720px){
          .ecpm{padding:26px 16px !important}
          .ecpm-classes{grid-template-columns:repeat(2,minmax(0,1fr))}
          .ecpm-classpill{min-width:0;flex-wrap:wrap;row-gap:2px}
          .ecpm-plbl{font-size:8.5px;padding:2px 6px}
          .ecpm-port .dot{width:8px;height:8px;border-width:1.5px}
          .ecpm-port .ring{width:8px;height:8px;margin:-4px 0 0 -4px;border-width:1.5px}
          .ecpm-hint{font-size:10px;padding:6px 12px;max-width:92%;white-space:normal;text-align:center}
          .pwin{left:4% !important;right:4%;top:auto !important;bottom:12px;width:auto !important;max-height:min(62vh,560px) !important}
        }
      ` }} suppressHydrationWarning />
    </div>
  );
}
