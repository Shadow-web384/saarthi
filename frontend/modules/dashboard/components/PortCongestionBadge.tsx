'use client';

export type CongestionLevel = 'High' | 'Medium' | 'Low';

/** Map a congestion value (days waiting) or a status string to a level. */
export function toCongestionLevel(input: number | string | undefined, fallback: CongestionLevel = 'Low'): CongestionLevel {
  if (typeof input === 'number') {
    if (input >= 2) return 'High';
    if (input >= 1.2) return 'Medium';
    return 'Low';
  }
  if (typeof input === 'string') {
    const s = input.toLowerCase();
    if (s.includes('congest') || s === 'high') return 'High';
    if (s.includes('medium') || s.includes('moderate')) return 'Medium';
    if (s.includes('good') || s.includes('low') || s.includes('clear')) return 'Low';
  }
  return fallback;
}

const STYLES: Record<CongestionLevel, { bg: string; border: string; color: string; dot: string; label: string }> = {
  High:   { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', dot: '#dc2626', label: 'HIGH CONGESTION' },
  Medium: { bg: '#fffbeb', border: '#fde68a', color: '#92400e', dot: '#f59e0b', label: 'MEDIUM CONGESTION' },
  Low:    { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534', dot: '#22c55e', label: 'LOW CONGESTION' },
};

/**
 * PortCongestionBadge — prominent High/Medium/Low port congestion badge.
 * <PortCongestionBadge level="High" days={2.5} />
 */
export default function PortCongestionBadge({ level, days, port, compact = false }: {
  level: CongestionLevel | string | number;
  days?: number;
  port?: string;
  compact?: boolean;
}) {
  const lvl = typeof level === 'string' || typeof level === 'number' ? toCongestionLevel(level) : 'Low';
  const s = STYLES[lvl];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: s.bg,
        border: `1px solid ${s.border}`,
        color: s.color,
        borderRadius: 999,
        padding: compact ? '2px 8px' : '3px 10px',
        fontSize: compact ? 9 : 10,
        fontWeight: 700,
        letterSpacing: '0.04em',
        whiteSpace: 'nowrap',
      }}
      title={`${port || 'Port'}: ${s.label}${days != null ? ` (${days.toFixed(1)} days waiting)` : ''}`}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, display: 'inline-block', flexShrink: 0 }} />
      {port ? `${port} • ` : ''}{lvl.toUpperCase()}{days != null ? ` ${days.toFixed(1)}d` : ''}
    </span>
  );
}
