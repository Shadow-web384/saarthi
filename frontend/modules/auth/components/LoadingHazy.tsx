'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

type Props = {
  title: string;
  detail?: string;
  durationMs?: number;
  onDone: () => void;
};

const BOXES = [
  { delay: 0, color: '#0e7490' },
  { delay: 0.18, color: '#06b6d4' },
  { delay: 0.36, color: '#155e75' },
];

export default function LoadingHazy({ title, detail, durationMs = 2600, onDone }: Props) {
  const [progress, setProgress] = useState(8);
  const [phase, setPhase] = useState<'loading' | 'unloading'>('loading');

  useEffect(() => {
    const started = Date.now();
    const tick = window.setInterval(() => {
      const ratio = Math.min(1, (Date.now() - started) / durationMs);
      setProgress(Math.round(8 + ratio * 92));
      setPhase(ratio < 0.55 ? 'loading' : 'unloading');
      if (ratio >= 1) {
        window.clearInterval(tick);
        onDone();
      }
    }, 80);
    return () => window.clearInterval(tick);
  }, [durationMs, onDone]);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'rgba(15, 23, 42, 0.28)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'rgba(255,255,255,0.94)',
          border: '1px solid rgba(226,232,240,0.9)',
          borderRadius: 24,
          padding: 28,
          boxShadow: '0 24px 70px rgba(15,23,42,0.18)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#0e7490' }}>
          {phase === 'loading' ? 'LOADING CARGO' : 'UNLOADING CARGO'}
        </div>
        <div style={{ margin: '18px auto 8px', width: 280, height: 120, position: 'relative' }}>
          <svg viewBox="0 0 280 120" width="280" height="120" aria-hidden="true">
            <path d="M0 92 Q40 84 80 92 T160 92 T240 92 T280 92 V120 H0 Z" fill="#e0f2fe" />
            <path d="M18 78 H168 L198 92 H28 Z" fill="#0f172a" />
            <path d="M168 78 L198 92 H168 Z" fill="#155e75" />
            <rect x="46" y="58" width="34" height="20" rx="3" fill="#0e7490" />
            <rect x="148" y="46" width="6" height="32" fill="#64748b" />
            <path d="M151 46 H214" stroke="#64748b" strokeWidth="3" />
            <path d="M208 46 V62" stroke="#94a3b8" strokeWidth="2" />
          </svg>
          {BOXES.map((box, index) => (
            <motion.div
              key={index}
              initial={{ x: phase === 'loading' ? 210 : 70, y: 18, opacity: 0.4 }}
              animate={{
                x: phase === 'loading' ? [210, 78 + index * 22] : [78 + index * 22, 210],
                y: [8, 28],
                opacity: 1,
              }}
              transition={{ duration: 1.1, delay: box.delay, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: 18,
                height: 16,
                borderRadius: 3,
                background: box.color,
                boxShadow: '0 4px 8px rgba(14,116,144,0.25)',
              }}
            />
          ))}
        </div>
        <h2 style={{ margin: '8px 0 0', fontSize: 22, color: '#0f172a' }}>{title}</h2>
        <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 13 }}>{detail || 'Hold on. This stays up only until the desk finishes.'}</p>
        <div style={{ marginTop: 18, height: 8, borderRadius: 99, background: '#e2e8f0', overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #0e7490, #06b6d4)', transition: 'width 80ms linear' }} />
        </div>
        <div style={{ marginTop: 8, fontSize: 11, color: '#94a3b8' }}>{progress}%</div>
      </motion.div>
    </div>
  );
}
