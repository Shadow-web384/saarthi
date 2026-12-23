'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { FreightUser } from '../lib/session';

type Props = {
  user: FreightUser;
  onDone: () => void;
};

const STEP_MS = 620;

export default function AdminVerification({ user, onDone }: Props) {
  const steps = [
    { label: 'Checking email', detail: user.email },
    { label: 'Verifying role', detail: `${user.side === 'owner' ? 'Ship Owner' : 'Shipper'} · ${user.role}` },
    { label: 'Checking organization', detail: user.org },
    { label: 'Validating token', detail: user.token.slice(0, 18) },
    { label: 'Admin approved', detail: 'Desk cleared this session' },
  ];
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (active >= steps.length) {
      const timer = window.setTimeout(onDone, 700);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setActive((value) => value + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [active, onDone, steps.length]);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 210,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'rgba(15, 23, 42, 0.34)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          width: '100%',
          maxWidth: 460,
          background: 'white',
          borderRadius: 24,
          border: '1px solid #e2e8f0',
          boxShadow: '0 24px 70px rgba(15,23,42,0.2)',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '18px 22px', background: '#0f172a', color: 'white', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.08em', color: '#67e8f9', fontWeight: 700 }}>ADMIN VERIFICATION</div>
            <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>Desk is checking this sign-in</div>
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8', alignSelf: 'center' }}>{Math.min(active, steps.length)}/{steps.length}</div>
        </div>
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {steps.map((step, index) => {
            const done = index < active;
            const current = index === active && active < steps.length;
            return (
              <div key={step.label} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', borderRadius: 12, background: current ? '#f0f9ff' : '#f8fafc', border: `1px solid ${current ? '#bae6fd' : '#e2e8f0'}` }}>
                <div style={{ width: 28, height: 28, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? '#0e7490' : 'white', color: done ? 'white' : '#94a3b8', border: '1px solid #e2e8f0', fontSize: 13, fontWeight: 800 }}>
                  {done ? '✓' : current ? '…' : index + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{step.label}</div>
                  <div style={{ fontSize: 11, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{step.detail}</div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
