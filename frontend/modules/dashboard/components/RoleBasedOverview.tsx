'use client';
import { useCurrency } from './CurrencyContext';

/**
 * RoleBasedOverview — different overview for Shipper vs Vessel Owner.
 *
 * Shipper sees: cargo procurement, freight forecast, contract recommendation.
 * Owner sees: vessel recommendation, fleet utilization, charter rates.
 */

const OWNER_ROLES = ['Vessel Operator', 'Captain', 'Chartering Manager'];

export function roleSide(role?: string): 'shipper' | 'owner' {
  return OWNER_ROLES.includes(role || '') ? 'owner' : 'shipper';
}

const CURRENT_ROLE = 'Freight Operations Lead';

export default function RoleBasedOverview() {
  const { fmt } = useCurrency();
  const isOwner = roleSide(CURRENT_ROLE);
  const roleLabel = CURRENT_ROLE;

  const cards = isOwner
    ? [
        { icon: '🚢', label: 'VESSEL RECOMMENDATION', value: 'Panamax 80k → Dhamra', sub: 'Draft 14m < 18m • 4 berths • Capesize-ready' },
        { icon: '📊', label: 'FLEET UTILIZATION', value: '82%', sub: '3 of 4 vessels on charter • 1 repositioning' },
        { icon: '💵', label: 'CHARTER RATE (TCE)', value: fmt(12450, { decimals: 0 }) + ' / day', sub: 'Panamax 12mo TCE • +3.2% vs last week' },
      ]
    : [
        { icon: '📦', label: 'CARGO PROCUREMENT', value: '75,000 MT', sub: 'Coking coal • Hay Point → Paradip • Q4 window' },
        { icon: '📈', label: 'FREIGHT FORECAST (3M)', value: '−19%', sub: 'BDI declining • optimal entry: WAIT' },
        { icon: '🤝', label: 'CONTRACT RECOMMENDATION', value: 'BOOK COA', sub: `11.8% cheaper than spot • ${fmt(26.5, { decimals: 1 })}/ton` },
      ];

  return (
    <div style={{ background: isOwner ? 'linear-gradient(135deg, #0f172a, #164e63)' : 'linear-gradient(135deg, #082f49, #0e7490)', borderRadius: 16, padding: '14px 18px', marginBottom: 16, border: '1px solid rgba(6,182,212,0.25)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>{isOwner ? '⚓' : '🏭'}</span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: 'white', letterSpacing: '0.06em' }}>
              {isOwner ? 'VESSEL OWNER OVERVIEW' : 'SHIPPER OVERVIEW'}
            </div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.65)', fontWeight: 600 }}>Role: {roleLabel}</div>
          </div>
        </div>
        <span style={{ fontSize: 8, fontWeight: 800, color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 999, padding: '3px 10px', letterSpacing: '0.1em' }}>
          {isOwner ? 'OWNER DESK' : 'SHIPPER DESK'}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 12 }}>
        {cards.map(c => (
          <div key={c.label} style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 12px' }}>
            <div style={{ fontSize: 8, fontWeight: 800, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.08em' }}>{c.icon} {c.label}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'white', marginTop: 4 }}>{c.value}</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>{c.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { useEffect, useState } from 'react';
// import { ALL_ROLES, findRole } from '@/shared/roles';
// const CURRENT_ROLE = 'Bulk Cargo Buyer';
// return findRole(role || CURRENT_ROLE).side;
// const [roleLabel, setRoleLabel] = useState(CURRENT_ROLE);
// const [side, setSide] = useState<'shipper' | 'owner'>('shipper');
//
// useEffect(() => {
//   try {
//     const raw = localStorage.getItem('freightiq_user');
//     if (!raw) return;
//     const user = JSON.parse(raw) as { role?: string; side?: string };
//     const role = user.role && ALL_ROLES.some((r) => r.label === user.role) ? user.role : CURRENT_ROLE;
//     const resolvedSide = user.side === 'owner' || user.side === 'shipper' ? user.side : roleSide(role);
//     setRoleLabel(role);
//     setSide(resolvedSide);
//   } catch { /* keep default */ }
// }, []);
//
// const isOwner = side === 'owner';
