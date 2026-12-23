'use client';

import type { FreightUser } from '../lib/session';

type Props = {
  user: FreightUser;
  plan: string;
  onSignOut: () => void;
  /** Enters the Dashboard part — the plan's stored `href: '/dashboard'` seat. */
  onOpenWorkspace?: () => void;
};

export default function WorkspaceHome({ user, plan, onSignOut, onOpenWorkspace }: Props) {
  const sideLabel = user.side === 'owner' ? 'Ship Owner' : 'Shipper';
  const cards = [
    { title: 'East coast board', detail: 'Paradip, Haldia, Vizag, Chennai, and Ennore are on the desk.' },
    { title: 'Active role', detail: `${sideLabel} · ${user.role}` },
    { title: 'Plan', detail: `${plan} is active for this account.` },
  ];

  return (
    <div style={{ minHeight: '100dvh', background: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 50%, #ffffff 100%)', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 880, margin: '0 auto' }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, #0e7490, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white' }}>S</div>
            <div>
              <div style={{ fontWeight: 800, color: '#0f172a' }}>Saarthi</div>
              <div style={{ fontSize: 12, color: '#0e7490', fontWeight: 800, letterSpacing: '0.15em' }}>MARITIME INTELLIGENCE</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onOpenWorkspace && (
              <button type="button" onClick={onOpenWorkspace} style={{ background: '#0e7490', border: 'none', borderRadius: 10, padding: '8px 14px', fontWeight: 700, fontSize: 13, color: 'white', cursor: 'pointer' }}>
                Open dashboard →
              </button>
            )}
            <button type="button" onClick={onSignOut} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 14px', fontWeight: 700, fontSize: 13, color: '#0f172a', cursor: 'pointer' }}>
              Sign out
            </button>
          </div>
        </header>

        <h1 style={{ margin: 0, fontSize: 32, color: '#0f172a' }}>Welcome back, {user.name}</h1>
        <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 14 }}>{user.email} · {sideLabel} · {user.role}</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginTop: 28 }}>
          {cards.map((card) => (
            <div key={card.title} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 18, padding: 18, boxShadow: '0 12px 30px rgba(15,23,42,0.05)' }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.05em', color: '#0e7490' }}>{card.title.toUpperCase()}</div>
              <div style={{ marginTop: 8, color: '#0f172a', fontSize: 15, lineHeight: 1.45 }}>{card.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
