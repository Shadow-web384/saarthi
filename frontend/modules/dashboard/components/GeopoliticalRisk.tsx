'use client';

/**
 * GeopoliticalRisk — geopolitical intelligence + maritime alerts
 * (mock feed shaped like official advisories; integrates with
 * /dashboard/risk-center and /dashboard/alerts).
 */

interface GeoItem {
  id: string;
  region: string;
  severity: 'High' | 'Medium' | 'Low';
  title: string;
  impact: string;
  source: string;
  age: string;
}

const GEO_INTEL: GeoItem[] = [
  {
    id: 'g1',
    region: 'Red Sea / Bab el-Mandeb',
    severity: 'High',
    title: 'Escort-convoy delays extend Bay of Bengal transits',
    impact: '+1.5–2 days on East Asia–India loops; war-risk premium on Suez routings. East Coast direct calls unaffected but bunker delta +4%.',
    source: 'Geopolitical desk • IMO situation summary',
    age: '2h ago',
  },
  {
    id: 'g2',
    region: 'Bay of Bengal',
    severity: 'Medium',
    title: 'Monsoon squall season — Vizag window tightening',
    impact: 'Weather windows 3–4h shorter mid-week; expect 0.5–1d anchorage time at Vizag through this window.',
    source: 'IMD maritime bulletin',
    age: '5h ago',
  },
  {
    id: 'g3',
    region: 'Straits of Malacca',
    severity: 'Medium',
    title: 'Piracy advisory zone active near Batu Ampar',
    impact: 'BMS patrol in place; no recent incidents on coal lanes. Maintain ISPS level 1.',
    source: 'IMB / maritime security feed',
    age: '9h ago',
  },
  {
    id: 'g4',
    region: 'Hormuz',
    severity: 'Low',
    title: 'Normal transit — no impact on India-bound coal',
    impact: 'Baseline risk only; no rerouting required for East Coast discharge calls.',
    source: 'Geopolitical desk',
    age: '1d ago',
  },
];

const MARITIME_ALERTS = [
  { id: 'a1', code: 'NAVAREA XI', severity: 'High' as const, text: 'Monsoon gale warning — Bay of Bengal, winds 45–55 kt, 22–24 Sep' },
  { id: 'a2', code: 'SITREP', severity: 'Medium' as const, text: 'Anchorage congestion expected Paradip — coal queue 2 vessels' },
  { id: 'a3', code: 'LOCAL', severity: 'Low' as const, text: 'Fishing activity advisory — Vizag approach lanes' },
  { id: 'a4', code: 'HYDRO', severity: 'Medium' as const, text: 'Tide restriction window Dhamra — 04:10–07:30 IST' },
];

const sevStyle = (s: 'High' | 'Medium' | 'Low') =>
  s === 'High'
    ? { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', chip: '#dc2626' }
    : s === 'Medium'
      ? { bg: '#fffbeb', border: '#fde68a', color: '#92400e', chip: '#f59e0b' }
      : { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534', chip: '#22c55e' };

export default function GeopoliticalRisk({ compact = false }: { compact?: boolean }) {
  const items = compact ? GEO_INTEL.slice(0, 2) : GEO_INTEL;
  return (
    <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ fontSize: 14, fontWeight: 800, margin: 0 }}>🌐 Risk & Geopolitical Intelligence</h3>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 9, fontWeight: 800, color: '#16a34a' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'pulse 2s infinite' }} />
          LIVE FEED
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
        {items.map(it => {
          const s = sevStyle(it.severity);
          return (
            <div key={it.id} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, padding: '10px 12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 9, fontWeight: 800, color: 'white', background: s.chip, padding: '2px 8px', borderRadius: 999, letterSpacing: '0.05em' }}>{it.severity.toUpperCase()}</span>
                <span style={{ fontSize: 10, fontWeight: 800, color: s.color, letterSpacing: '0.03em' }}>{it.region.toUpperCase()}</span>
                <span style={{ fontSize: 9, color: '#94a3b8', marginLeft: 'auto' }}>{it.age}</span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginTop: 5 }}>{it.title}</div>
              {!compact && <div style={{ fontSize: 11, color: '#475569', marginTop: 3 }}>{it.impact}</div>}
              <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 4 }}>{it.source}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Maritime alerts strip (NAVAREA-style) for the Alerts page. */
export function MaritimeAlerts() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {MARITIME_ALERTS.map(a => {
        const s = sevStyle(a.severity);
        return (
          <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8, background: s.bg, border: `1px solid ${s.border}`, borderRadius: 10, padding: '7px 10px' }}>
            <span style={{ fontSize: 8, fontWeight: 800, color: 'white', background: s.chip, padding: '2px 7px', borderRadius: 6, whiteSpace: 'nowrap' }}>{a.code}</span>
            <span style={{ fontSize: 11, color: '#334155', fontWeight: 600, flex: 1 }}>{a.text}</span>
          </div>
        );
      })}
    </div>
  );
}
