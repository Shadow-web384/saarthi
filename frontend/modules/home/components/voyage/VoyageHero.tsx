/* ============================================================================
   VoyageHero.tsx — drop-in animated hero + ocean background
   ---------------------------------------------------------------------------
   Zero runtime dependencies: no three.js, no GSAP, no framer-motion, no Lenis.
   The canvas scene (voyage-core.js, ~4 KB gzipped) sails a bulk carrier from
   Paradip to Vizag as the visitor scrolls: dawn → midday → golden hour →
   monsoon squall → night arrival, with the sea state, cargo load, smoke,
   wake and navigation lights all tracking scroll position.

   Usage (Next.js App Router):
     // app/page.tsx
     import VoyageHero, { VoyageBackground } from '@/components/voyage/VoyageHero';

     export default function Page() {
       return (
         <>
           <VoyageBackground />      // fixed ocean behind the whole page, render once
           <main className="relative z-10">
             <VoyageHero
               eyebrow="MARITIME FREIGHT INTELLIGENCE • EAST INDIA COAST"
               titleTop="FROM CARGO"
               titleAccent="TO CHARTER."
               primary={{ label: 'Launch Platform →', href: '/login' }}
               secondary={{ label: 'Sign In', href: '/login' }}
             />
             // existing sections scroll over the ocean
           </main>
         </>
       );
     }
   ========================================================================== */
'use client';

import React, {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { createVoyage } from './voyage-core';
import './voyage-hero.css';

/* -------------------------------------------------------------- public types */
export type VoyageInstance = NonNullable<ReturnType<typeof createVoyage>>;
export type Waypoint = { label: string; note: string };
export type MarketLine = { symbol: string; value: string; change: string };
export type TelemetrySnapshot = {
  lat: string; lon: string; draft: string; sea: string;
  sog: string; hdg: string; bdi: string; bdiChange: string;
};
export type Cta = { label: string; href: string };

export type VoyageHeroProps = {
  eyebrow?: string;
  titleTop?: string;
  titleAccent?: string;
  description?: string;
  primary?: Cta;
  secondary?: Cta;
  onPrimaryClick?: (e: React.MouseEvent) => void;
  onSecondaryClick?: (e: React.MouseEvent) => void;
  /** trust strip copy — pass null to hide */
  trust?: string | null;
  /** voyage-plan rail entries — pass [] to hide the left HUD */
  waypoints?: Waypoint[];
  /** bottom market ticker entries — pass [] to hide it */
  markets?: MarketLine[];
  /** hide the telemetry panel */
  showTelemetry?: boolean;
  /** letters rise out of the fog on mount */
  animateTitle?: boolean;
  children?: React.ReactNode;
  className?: string;
};

/* ------------------------------------------------ shared voyage instance */
let activeVoyage: VoyageInstance | null = null;

/** Current scene instance, or null before the background mounts. */
export function getActiveVoyage(): VoyageInstance | null { return activeVoyage; }

/* ------------------------------------------------------------------ canvas */
export function VoyageBackground({
  className, reducedMotion, onReady,
}: {
  className?: string;
  /** force reduced motion on/off instead of reading the media query */
  reducedMotion?: boolean;
  onReady?: (voyage: VoyageInstance | null) => void;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !stageRef.current) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    // Clear any previous instance that might have leaked
    if (activeVoyage) {
      try { activeVoyage.destroy(); } catch {}
      activeVoyage = null;
    }
    const voyage = createVoyage(canvas, {
      container: stage,
      reducedMotion,
    });
    if (!voyage) return;
    // Bulletproof: force ship visible at hero on mount (fixes dashboard->home where scrollY preserved makes progress=1)
    try {
      voyage.setProgress(0);
      // Scroll to top to reset document scroll after navigation from dashboard
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as any });
      }
    } catch {}
    // Release forced progress after content measured, let scroll drive it
    const t1 = setTimeout(() => {
      try { voyage.setProgress(null); } catch {}
    }, 1300);
    // Force resize multiple times as layout settles (Next.js client navigation, images, fonts)
    const resizeTimes = [50, 150, 350, 700, 1200];
    const resizeIds: number[] = [];
    resizeTimes.forEach(ms => {
      const id = window.setTimeout(() => {
        try { voyage.resize(); } catch {}
      }, ms);
      resizeIds.push(id);
    });
    // ResizeObserver for any container size change (fixes 0-size canvas after nav)
    let ro: ResizeObserver | null = null;
    try {
      ro = new ResizeObserver(() => {
        try { voyage.resize(); } catch {}
      });
      ro.observe(stage);
      ro.observe(document.documentElement);
    } catch {}
    activeVoyage = voyage;
    onReady?.(voyage);
    return () => {
      resizeIds.forEach(id => clearTimeout(id));
      clearTimeout(t1);
      if (ro) try { ro.disconnect(); } catch {}
      if (activeVoyage === voyage) activeVoyage = null;
      try { voyage.destroy(); } catch {}
    };
  }, [reducedMotion, onReady]);

  return (
    <div ref={stageRef} className={['fiq-stage', className].filter(Boolean).join(' ')} aria-hidden="true" style={{position:'fixed', inset:0, zIndex:0, pointerEvents:'none', overflow:'hidden', background:'#dbe9f3'}}>
      <canvas ref={canvasRef} className="fiq-canvas" style={{display:'block', width:'100%', height:'100%'}} />
      <div className="fiq-atmos" style={{position:'absolute', inset:0, background:'radial-gradient(120% 90% at 50% -8%, rgba(255,255,255,.16), transparent 55%), radial-gradient(150% 110% at 50% 118%, rgba(3,20,35,.20), transparent 62%)'}} />
      <div className="fiq-grain" style={{position:'absolute', inset:0, opacity:.055, backgroundImage:`url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='140' height='140' filter='url(%23n)' opacity='.42'/></svg>")`}} />
    </div>
  );
}

const DEFAULT_WAYPOINTS: Waypoint[] = [
  { label: 'BERTH • PARADIP', note: '17.5 M DRAFT' },
  { label: 'OUTER CHANNEL', note: 'PILOT ABOARD' },
  { label: 'DHAMRA ROADS', note: '18.0 M DRAFT' },
  { label: 'MONSOON BELT', note: 'SEA STATE 5' },
  { label: 'VIZAG APPROACH', note: '16.5 M DRAFT' },
  { label: 'SHIP TO SHIP', note: 'DELIVERY' },
];

const DEFAULT_MARKETS: MarketLine[] = [
  { symbol: 'PDP→CJK', value: '9.85', change: '+1.2%' },
  { symbol: 'DHM→SEA', value: '12.40', change: '-0.4%' },
  { symbol: 'VIZ→JPN', value: '14.10', change: '+0.8%' },
  { symbol: 'BDI', value: '1,842', change: '+0.6%' },
  { symbol: 'BRENT', value: '74.20', change: '-0.3%' },
  { symbol: 'VLSFO', value: '592', change: '+0.9%' },
];

/* --------------------------------------------------------- split headline */
function SplitLine({ text, startIndex }: { text: string; startIndex: number }) {
  return (
    <>
      {text.split('').map((ch, i) => (ch === ' '
        ? <span key={`s${i}`}> </span>
        : (
          <span
            key={`c${i}`}
            className="fiq-ch"
            style={{ animationDelay: `${(0.2 + (startIndex + i) * 0.032).toFixed(3)}s` }}
          >
            {ch}
          </span>
        )))}
    </>
  );
}

/* -------------------------------------------------------------------- hero */
export default function VoyageHero({
  eyebrow = 'MARITIME FREIGHT INTELLIGENCE • EAST INDIA COAST',
  titleTop = 'FROM CARGO',
  titleAccent = 'TO CHARTER.',
  description = 'The complete intelligence layer for bulk cargo operations. Forecast rates, optimize vessels, and make charter decisions with confidence. Paradip 17.5m • Dhamra 18m • Vizag 16.5m.',
  primary = { label: 'Explore Platform ↓', href: '#platform' },
  secondary = { label: 'Live Market', href: '/market' },
  onPrimaryClick,
  onSecondaryClick,
  trust = 'THE TRUST LAYER FOR MARITIME • FROM PORT TO PORT',
  waypoints = DEFAULT_WAYPOINTS,
  markets = DEFAULT_MARKETS,
  showTelemetry = true,
  animateTitle = true,
  children,
  className,
}: VoyageHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const railFillRef = useRef<HTMLElement | null>(null);
  const [wpIndex, setWpIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [tele, setTele] = useState<TelemetrySnapshot | null>(null);

  useEffect(() => {
    if (!animateTitle) { setReady(true); return; }
    const id = window.setTimeout(() => setReady(true), 80);
    return () => window.clearTimeout(id);
  }, [animateTitle]);

  /* HUD readouts track the same scene instance the canvas renders */
  useEffect(() => {
    let raf = 0;
    let lastWp = -1;
    let lastBucket = '';
    const tick = () => {
      raf = window.requestAnimationFrame(tick);
      const voyage = getActiveVoyage();
      if (!voyage) return;
      const p = voyage.getProgress();
      const S = voyage.state;

      if (railFillRef.current) railFillRef.current.style.height = `${(p * 100).toFixed(1)}%`;
      if (waypoints.length) {
        const idx = Math.min(waypoints.length - 1, Math.floor(p * waypoints.length + 0.0001));
        if (idx !== lastWp) { lastWp = idx; setWpIndex(idx); }
      }
      /* repaint the readouts ~4×/s instead of every frame */
      const bucket = `${Math.round(p * 40)}-${Math.round(S.sea * 4)}-${S.night > 0.5 ? 'n' : 'd'}`;
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        setTele({
          lat: `${(20.29 + (15.42 - 20.29) * p).toFixed(3)}°N`,
          lon: `${(86.61 + (82.35 - 86.61) * p).toFixed(3)}°E`,
          draft: `${(17.5 - 1.4 * p).toFixed(1)} m`,
          sea: `${1 + Math.round(S.sea * 5)} · ${S.sea < 0.4 ? 'MOD' : S.sea < 0.72 ? 'ROUGH' : 'V.RGH'}`,
          sog: `${(12.6 - S.sea * 1.8).toFixed(1)} kn`,
          hdg: `${187 + Math.round(Math.sin(S.t * 0.1) * 9)}°`,
          bdi: Math.round(1842 + p * 120).toLocaleString('en-US'),
          bdiChange: `▲ ${(0.6 + S.sea).toFixed(1)}%`,
        });
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [waypoints]);

  /* The rail / telemetry / ticker are viewport-fixed (they belong to the hero HUD), so
   * without this they would float over every section further down the page and break the
   * seam between sections. They fade out over the last third of the hero leaving view. */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let raf = 0;
    const apply = () => {
      const vh = window.innerHeight;
      const bottom = el.getBoundingClientRect().bottom;
      const t = Math.min(1, Math.max(0, bottom / (vh * 0.34)));
      el.querySelectorAll<HTMLElement>('.fiq-rail,.fiq-tele,.fiq-ticker').forEach((h) => {
        h.style.opacity = t.toFixed(3);
        h.style.visibility = t < 0.03 ? 'hidden' : 'visible';
      });
    };
    const onScroll = () => { window.cancelAnimationFrame(raf); raf = window.requestAnimationFrame(apply); };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const marketTrack = useMemo(() => [...markets, ...markets], [markets]);

  return (
    <section ref={sectionRef} className={['fiq', 'fiq-hero', ready ? 'is-ready' : '', className].filter(Boolean).join(' ')}>
      {waypoints.length > 0 && (
        <aside className="fiq-rail">
          <h4>VOYAGE PLAN • {String(waypoints.length).padStart(2, '0')}</h4>
          <div className="fiq-rail-track">
            <div className="fiq-rail-line"><i ref={railFillRef} /></div>
            {waypoints.map((w, i) => (
              <div key={w.label} className={`fiq-wp${i === wpIndex ? ' is-on' : ''}`}>
                <b>{w.label}</b>
                <em>{w.note}</em>
              </div>
            ))}
          </div>
        </aside>
      )}

      {showTelemetry && tele && (
        <aside className="fiq-tele">
          <div><span className="fiq-dot" /><span className="k">FEED</span> <span className="live">LIVE</span> • BAY OF BENGAL</div>
          <div><span className="k">LAT</span> <b>{tele.lat}</b>  <span className="k">LON</span> <b>{tele.lon}</b></div>
          <div><span className="k">DRAFT</span> <b>{tele.draft}</b>  <span className="k">SEA ST</span> <b>{tele.sea}</b></div>
          <div><span className="k">SOG</span> <b>{tele.sog}</b>  <span className="k">HDG</span> <b>{tele.hdg}</b></div>
          <div><span className="k">BDI</span> <b>{tele.bdi}</b> <span className="live">{tele.bdiChange}</span></div>
        </aside>
      )}

      {markets.length > 0 && (
        <nav className="fiq-ticker">
          <div className="fiq-ticker-track">
            {marketTrack.map((m, i) => (
              <span key={`${m.symbol}-${i}`}>
                {m.symbol} <b>${m.value}</b>{' '}
                <i className={m.change.trim().startsWith('-') ? 'fiq-dn' : 'fiq-up'}>{m.change}</i>  •
              </span>
            ))}
          </div>
        </nav>
      )}

      <div className="fiq-halo">
        {eyebrow && <span className="fiq-pill"><i className="fiq-ping" />{eyebrow}</span>}
        <h1 className="fiq-title">
          {animateTitle ? <SplitLine text={titleTop} startIndex={0} /> : titleTop}
          <br />
          <span className="fiq-accent">{titleAccent}</span>
        </h1>
        {description && <p className="fiq-sub">{description}</p>}
        <div className="fiq-cta">
          {primary && <a className="fiq-btn solid" href={primary.href} onClick={onPrimaryClick}>{primary.label}</a>}
          {secondary && <a className="fiq-btn ghost" href={secondary.href} onClick={onSecondaryClick}>{secondary.label}</a>}
        </div>
        {trust && <div className="fiq-trust"><i />{trust}</div>}
        {children}
      </div>

      <div className="fiq-cue">
        SCROLL TO SAIL • EAST COAST VOYAGE
        <span className="bar"><i /></span>
      </div>
    </section>
  );
}
