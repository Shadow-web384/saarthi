'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import '../../../styles/cargo-ship-loader.css';

interface HazyState {
  id: number;
  label: string;
  type: 'loading' | 'downloading';
  done: boolean;
  /** real process progress, 0..1 */
  progress: number;
}

export type HazyHide = (progress?: number) => void;

const Ctx = createContext<{ show: (label?: string, type?: 'loading' | 'downloading') => HazyHide }>({
  show: () => () => {},
});

let hazySeq = 0;
const MIN_SHOWN_MS = 1600;      // never flash — keep it up for ~1.6s
const SYNTH_FULL_MS = 2500;     // elapsed-based progress scale for silent processes
const SYNTH_CAP = 0.95;         // never claim 100% before the process actually finished

/**
 * LoadingHazyDashboard — middle-screen cargo-ship loader, shown ONLY until
 * the operation finishes (minimum ~1.6s).
 *
 * The crane scene (cargo-ship-loader) plays in the center of the screen while
 * the process runs. The bar + percentage show the REAL process progress:
 *  - callers may report it:  const hide = show('…'); hide(0.4); …; hide();
 *  - silent processes (plain fetches) get elapsed-based progress (capped at
 *    95% until the caller says it's done), so it still tracks the work.
 * The crane speed is continuously matched to the real progress, and when the
 * process finishes the scene catches up, the ship slips away, the fog lifts
 * and the overlay disappears on its own.
 *
 * Wrap the dashboard in <LoadingHazyProvider> (done in DashboardLayout),
 * then anywhere: const { show } = useLoadingHazy();
 *   const hide = show('Optimizing route…');
 *   …do work… (optionally hide(0.5) mid-way)
 *   hide();
 */
export function LoadingHazyProvider({ children }: { children: ReactNode }) {
  const [hazy, setHazy] = useState<HazyState | null>(null);
  const minShownUntil = useRef(0);
  const startedAt = useRef(0);
  const reported = useRef<{ value: number; at: number } | null>(null);

  const show = useCallback((label = 'Loading…', type: 'loading' | 'downloading' = 'loading'): HazyHide => {
    minShownUntil.current = Date.now() + MIN_SHOWN_MS;
    startedAt.current = Date.now();
    reported.current = null;
    const id = ++hazySeq;
    setHazy({ id, label, type, done: false, progress: 0 });
    const finish = () => {
      const wait = Math.max(0, minShownUntil.current - Date.now());
      window.setTimeout(() => {
        reported.current = { value: 1, at: Date.now() };
        // id-scoped: a stale hide() from a replaced overlay must never
        // complete a NEWER overlay
        setHazy(h => (h && h.id === id ? { ...h, done: true, progress: 1 } : h));
      }, wait);
    };
    return (progress?: number) => {
      if (typeof progress === 'number') {
        const p = Math.max(0, Math.min(1, progress));
        reported.current = { value: p, at: Date.now() };
        setHazy(h => (h && h.id === id && !h.done ? { ...h, progress: p } : h));
        return;
      }
      finish();
    };
  }, []);

  const onExited = useCallback(() => setHazy(null), []);

  // Progress engine: while active, track the real process. Explicit reports
  // win; otherwise synthesize elapsed-based progress (0→95% over 2.5s).
  useEffect(() => {
    if (!hazy || hazy.done) return;
    const iv = window.setInterval(() => {
      const now = Date.now();
      const rep = reported.current;
      const synth = Math.min(SYNTH_CAP, (now - startedAt.current) / SYNTH_FULL_MS);
      // the last explicit report stays authoritative (never drops backwards);
      // silent work is covered by the elapsed-based synthesis underneath
      const next = Math.max(synth, rep ? rep.value : 0);
      setHazy(h => (h && !h.done && Math.abs(h.progress - next) > 0.005 ? { ...h, progress: next } : h));
    }, 200);
    return () => window.clearInterval(iv);
  }, [hazy?.id, hazy?.done]); // eslint-disable-line react-hooks/exhaustive-deps

  // safety net: never leave the overlay mounted if the exit callback is lost
  // (4.5s covers catch-up + ship departure + fog lift at full speed)
  useEffect(() => {
    if (!hazy?.done) return;
    const t = window.setTimeout(() => setHazy(null), 4500);
    return () => window.clearTimeout(t);
  }, [hazy?.done]);

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <AnimatePresence>
        {hazy && <HazyOverlay key={hazy.id} state={hazy} onExited={onExited} />}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

function HazyOverlay({ state, onExited }: { state: HazyState; onExited: () => void }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const exitedRef = useRef(false);
  const failedRef = useRef(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const modeRef = useRef<'load' | 'unload'>(state.type === 'downloading' ? 'unload' : 'load');

  const onExitedOnce = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    onExited();
  }, [onExited]);

  // same-origin access to the standalone loader document
  const ev = useCallback((expr: string): any => {
    try {
      const win = iframeRef.current?.contentWindow as any;
      if (!win || typeof win.eval !== 'function') return null;
      return win.eval(expr);
    } catch {
      return null;
    }
  }, []);

  // The iframe runs the user's standalone cargo-ship-loader byte-for-byte in
  // its own document (exactly as it runs when opened as a file). After load
  // we take over its demo instance: neutralize the auto-restart and set mode.
  const onIframeLoad = useCallback(() => {
    if (failedRef.current) return;
    try {
      if (!ev('typeof loader !== "undefined" && !!loader')) throw new Error('loader instance not found in iframe');
      ev('loader.onComplete = null'); // stop the demo auto-restart loop
      if (modeRef.current === 'unload') ev('loader.start("unload")');
      setReady(true);
    } catch (e) {
      console.error('[Saarthi] cargo loader iframe failed — showing fallback', e);
      failedRef.current = true;
      setFailed(true);
    }
  }, [ev]);

  // if the iframe never comes up, show the fallback instead of a dead scene
  useEffect(() => {
    if (ready || failed) return;
    const t = window.setTimeout(() => {
      if (!ev('typeof loader !== "undefined" && !!loader')) {
        failedRef.current = true;
        setFailed(true);
      }
    }, 5000);
    return () => window.clearTimeout(t);
  }, [ready, failed, ev]);

  // pace-match the crane to the REAL process progress, and drive the finish:
  // catch-up → ship departure → fog lift → unmount.
  useEffect(() => {
    if (!ready) return;
    const iv = window.setInterval(() => {
      if (exitedRef.current) return;
      const st = stateRef.current;
      const cur = ev('typeof loader !== "undefined" ? loader.progress : null');
      if (typeof cur !== 'number') return;
      const hidden = ev('document.getElementById("loader").style.display') === 'none';
      const notDocked = ev('["departPrep","depart","swapMid","arrive"].indexOf(loader.phase) !== -1');
      if (st.done) {
        if (hidden) {
          onExitedOnce();
          return;
        }
        if (notDocked) ev('loader.speed = 5.5');
        else if (cur >= 0.9) ev('if (!loader.exiting) loader._enter("complete")');
        else ev('loader.speed = 9');
      } else {
        if (hidden) {
          // the scene finished a full cycle early (very long process) — loop it
          ev(`loader.start("${modeRef.current}")`);
          return;
        }
        const target = Math.min(st.progress, 0.99);
        const diff = target - cur;
        const speed = diff > 0.04 ? Math.min(5.5, 1.45 + diff * 12) : diff < -0.04 ? Math.max(0.3, 1.45 + diff * 9) : 1.45;
        ev(`loader.speed = ${speed.toFixed(2)}`);
      }
    }, 150);
    return () => window.clearInterval(iv);
  }, [ready, onExitedOnce, ev]);

  const pct = state.done ? 100 : Math.round(Math.min(state.progress, 1) * 100);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      className="csl-overlay"
    >
      <div className="csl-label">
        {state.label} <span className="csl-label-pct">{pct}%</span>
      </div>
      {!failed && (
        <iframe
          ref={iframeRef}
          src="/cargo-loader/index.html"
          onLoad={onIframeLoad}
          title="Cargo ship loader"
          className="csl-iframe"
        />
      )}
      {failed && (
        <div className="csl-fallback">
          <div className="csl-fallback-emoji">🚢</div>
          <div className="csl-fallback-track">
            <div className="csl-fallback-bar" style={{ width: `${pct}%` }} />
          </div>
          <div className="csl-fallback-pct">{pct}%</div>
        </div>
      )}
    </motion.div>
  );
}

export function useLoadingHazy() {
  return useContext(Ctx);
}
