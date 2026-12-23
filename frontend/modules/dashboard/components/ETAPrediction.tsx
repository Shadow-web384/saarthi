'use client';

/**
 * ETAPrediction — ETA with total allowable time.
 * Computes arrival (today + transit days) against the delivery deadline
 * and shows On Track / At Risk / Late status with a timeline bar.
 */
export default function ETAPrediction({ origin, destination, transitDays, allowableDays, deadline, compact = false }: {
  origin?: string;
  destination?: string;
  transitDays: number;
  allowableDays?: number;
  deadline?: string;
  compact?: boolean;
}) {
  const allowable = allowableDays ?? 15;
  const etaDate = new Date(Date.now() + transitDays * 86400000);
  const dlDate = deadline ? new Date(deadline + 'T00:00:00') : new Date(Date.now() + allowable * 86400000);
  const remainingDays = Math.round((dlDate.getTime() - etaDate.getTime()) / 86400000);
  const pct = Math.max(0, Math.min(100, (transitDays / allowable) * 100));

  let status = 'ON TRACK';
  let color = '#16a34a';
  let bg = '#f0fdf4';
  let border = '#bbf7d0';
  if (remainingDays < 0) { status = 'LATE'; color = '#dc2626'; bg = '#fef2f2'; border = '#fecaca'; }
  else if (remainingDays < 2) { status = 'AT RISK'; color = '#d97706'; bg = '#fffbeb'; border = '#fde68a'; }

  const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 12, padding: compact ? 10 : 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ fontSize: compact ? 10 : 11, fontWeight: 700, color: '#0f172a', letterSpacing: '0.05em' }}>
          🧭 ETA PREDICTION • TOTAL ALLOWABLE TIME
        </div>
        <span style={{ fontSize: compact ? 9 : 10, fontWeight: 800, color, background: 'white', border: `1px solid ${border}`, padding: '2px 10px', borderRadius: 999 }}>{status}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: compact ? '1fr 1fr' : '1fr 1fr 1fr 1fr', gap: 8, marginTop: 10 }}>
        <ETAMetric label="ORIGIN" value={origin ? origin.split(',')[0] : '—'} />
        <ETAMetric label="DISCHARGE" value={destination ? destination.split(',')[0].split('•')[0].trim() : '—'} />
        <ETAMetric label="ETA (ARRIVAL)" value={fmtDate(etaDate)} accent={color} />
        <ETAMetric label="ALLOWABLE BY" value={fmtDate(dlDate)} />
      </div>
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>
          <span>Transit {transitDays}d</span>
          <span>Allowable {allowable}d</span>
          <span style={{ color, fontWeight: 700 }}>{remainingDays >= 0 ? `${remainingDays}d buffer` : `${-remainingDays}d OVER`}</span>
        </div>
        <div style={{ height: 6, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 999, transition: 'width 0.4s' }} />
        </div>
      </div>
    </div>
  );
}

function ETAMetric({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 10px' }}>
      <div style={{ fontSize: 8, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.06em' }}>{label}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: accent || '#0f172a', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</div>
    </div>
  );
}
