'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';

// The dashboard is ONE experience — moving between its sections should NOT
// replay a page transition. The sweep only plays when ENTERING the dashboard
// area (/dashboard or /dashboard/*) or EXITING it.
const isDashboardZone = (p: string) => p === '/dashboard' || p.startsWith('/dashboard/');

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [zone, setZone] = useState<'dash' | 'home'>(() => (isDashboardZone(pathname) ? 'dash' : 'home'));
  const [isTransitioning, setIsTransitioning] = useState(false);
  const prevZone = useRef(zone);
  const isFirstRender = useRef(true);

  useEffect(() => {
    // Skip transition on first render
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const z = isDashboardZone(pathname) ? 'dash' : 'home';
    // Only transition when crossing the dashboard boundary. Swap the zone
    // immediately so the old page animates OUT and the new one IN while the
    // wave sweeps — delaying the swap would show the new page, then re-fade it.
    if (prevZone.current !== z) {
      prevZone.current = z;
      setZone(z);
      setIsTransitioning(true);
      const timer = setTimeout(() => setIsTransitioning(false), 450);
      return () => clearTimeout(timer);
    }
  }, [pathname]);

  return (
    <>
      {/* popLayout: when a transition does play, the new zone mounts immediately
          while the old one fades out on top — no sequential wait. */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={zone}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{
            duration: 0.22,
            ease: [0.22, 1, 0.36, 1]
          }}
        >
          {children}
        </motion.div>
      </AnimatePresence>

      {/* Subtle wave transition — only on enter/exit of the dashboard */}
      <AnimatePresence>
        {isTransitioning && (
          <>
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: '0%' }}
              exit={{ y: '-100%' }}
              transition={{ duration: 0.3, ease: [0.76, 0, 0.24, 1] }}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'linear-gradient(180deg, #0e7490 0%, #06b6d4 100%)',
                zIndex: 9998,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                transition={{ delay: 0.1, duration: 0.2 }}
                style={{ textAlign: 'center', color: 'white' }}
              >
                <div style={{ fontSize: 28 }}>🚢</div>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6, letterSpacing: '0.1em' }}>Saarthi</div>
              </motion.div>
            </motion.div>
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: '0%' }}
              exit={{ y: '-100%' }}
              transition={{ duration: 0.3, ease: [0.76, 0, 0.24, 1], delay: 0.04 }}
              style={{
                position: 'fixed',
                inset: 0,
                background: '#e0f2fe',
                zIndex: 9997,
                pointerEvents: 'none',
              }}
            />
          </>
        )}
      </AnimatePresence>
    </>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// // Shared page transition. Inside the dashboard zone, sections do NOT replay a
// // transition; the sweep only plays when entering or leaving the dashboard.
// const isDashboardZone = (p: string) => p === '/dashboard' || p.startsWith('/dashboard/');
//
// const inDashboard = isDashboardZone(pathname);
// const [zone, setZone] = useState<'dash' | 'home'>(() => (inDashboard ? 'dash' : 'home'));
// const [key, setKey] = useState(pathname);
// const prevZone = useRef(zone);
// prevZone.current = zone;
// const z = isDashboardZone(pathname) ? 'dash' : 'home';
// if (prevZone.current !== z) {
//   prevZone.current = z;
//   setZone(z);
//   setKey(pathname);
//   setIsTransitioning(true);
//   const timer = setTimeout(() => setIsTransitioning(false), 450);
//   return () => clearTimeout(timer);
// }
// if (z === 'dash' && prevPathname.current !== pathname) {
//   // Dashboard is one experience: swap content without a transition sweep.
//   prevPathname.current = pathname;
//   setKey(pathname);
//   return;
// }
// prevPathname.current = pathname;
// setKey(pathname);
// const timer = setTimeout(() => setIsTransitioning(false), 700);
// }, [pathname, zone]);
// <AnimatePresence mode={inDashboard ? 'popLayout' : 'wait'} initial={false}>
//   key={key}
//   transition={{ duration: inDashboard ? 0.22 : 0.35, ease: [0.22, 1, 0.36, 1] }}
