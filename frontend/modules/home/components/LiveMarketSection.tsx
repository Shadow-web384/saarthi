'use client';
import { useEffect, useMemo, useState } from 'react';

// ---------------------------------------------------------------------------
// Live Market — Baltic-style indices, freight rates and port congestion with
// a live green pulse. Deterministic seeded mock series (real-dataset shape),
// jittered client-side so the board breathes without any API.
// ---------------------------------------------------------------------------

function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

interface IndexRow {
  sym: string;
  name: string;
  value: number;
  chg: number; // %
  series: number[];
  color: string;
}

interface RateRow {
  route: string;
  cls: string;
  rate: string;
  unit: string;
  chg: number;
}

function sparkPath(series: number[], w: number, h: number, pad = 3) {
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const step = (w - pad * 2) / (series.length - 1);
  return series
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(pad + i * step).toFixed(1)},${(h - pad - ((v - min) / span) * (h - pad * 2)).toFixed(1)}`)
    .join(' ');
}

function buildIndices(): IndexRow[] {
  const mk = (seed: number, n: number, base: number, vol: number) => {
    const rnd = seeded(seed);
    let v = base;
    return Array.from({ length: n }, () => (v = Math.max(50, v * (1 + (rnd() - 0.5) * vol))));
  };
  const defs: Array<[string, string, number, number, string]> = [
    ['BDI', 'Baltic Dry Index', 1894, 0.035, '#0e7490'],
    ['BCI', 'Baltic Capesize', 2861, 0.05, '#dc2626'],
    ['BPI', 'Baltic Panamax', 1547, 0.03, '#d97706'],
    ['BSI', 'Baltic Supramax', 1189, 0.025, '#0891b2'],
    ['BHSI', 'Baltic Handysize', 712, 0.02, '#16a34a'],
  ];
  return defs.map(([sym, name, base, vol, color], i) => {
    const series = mk(97 + i * 31, 28, base, vol);
    const value = Math.round(series[series.length - 1]);
    const prev = series[series.length - 2];
    return { sym, name, value, chg: +(((value - prev) / prev) * 100).toFixed(2), series, color };
  });
}

const RATES: RateRow[] = [
  { route: 'Paradip → Qingdao', cls: 'Capesize', rate: '$9.85', unit: '/t iron ore', chg: +2.4 },
  { route: 'Vizag → Rotterdam', cls: 'Panamax', rate: '$24,800', unit: '/day', chg: +1.1 },
  { route: 'Kakinada → Ho Chi Minh', cls: 'Supramax', rate: '$13,400', unit: '/day', chg: -0.8 },
  { route: 'Haldia → Chittagong', cls: 'Handysize', rate: '$8,900', unit: '/day', chg: +0.6 },
  { route: 'Tuticorin → Colombo', cls: 'Handysize', rate: '$7,450', unit: '/day', chg: -1.3 },
  { route: 'Ennore → Singapore', cls: 'Supramax', rate: '$41.20', unit: '/t coal', chg: +3.2 },
];

const CONGESTION: Array<{ port: string; level: 'LOW' | 'MEDIUM' | 'HIGH'; vessels: number; wait: string }> = [
  { port: 'Kolkata', level: 'HIGH', vessels: 26, wait: '72 h' },
  { port: 'Chennai', level: 'HIGH', vessels: 22, wait: '58 h' },
  { port: 'Paradip', level: 'MEDIUM', vessels: 18, wait: '34 h' },
  { port: 'Visakhapatnam', level: 'MEDIUM', vessels: 15, wait: '29 h' },
  { port: 'Tuticorin', level: 'MEDIUM', vessels: 9, wait: '21 h' },
  { port: 'Haldia', level: 'MEDIUM', vessels: 8, wait: '19 h' },
  { port: 'Kakinada', level: 'LOW', vessels: 5, wait: '9 h' },
  { port: 'Ennore', level: 'LOW', vessels: 3, wait: '6 h' },
];

const lvlColor = { LOW: '#16a34a', MEDIUM: '#d97706', HIGH: '#dc2626' } as const;

// Kept in its own component so the per-second clock update does not re-render
// the whole market board.
function LiveClock() {
  const [clock, setClock] = useState('');
  useEffect(() => {
    const f = () => setClock(new Date().toLocaleTimeString('en-IN', { hour12: false, timeZone: 'Asia/Kolkata' }));
    f();
    const t = setInterval(f, 1000);
    return () => clearInterval(t);
  }, []);
  return <>{clock}</>;
}

export default function LiveMarketSection() {
  const indices = useMemo(buildIndices, []);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 2000);
    return () => clearInterval(t);
  }, []);

  const jitter = (seed: number) => {
    const j = Math.sin(tick * 1.7 + seed) * 0.4 + Math.sin(tick * 0.9 + seed * 2.3) * 0.3;
    return j;
  };

  return (
    <div className="glass soft lms" style={{ padding: '44px 40px' }}>
      <div className="lms-head">
        <div>
          <div className="kicker rv">LIVE MARKET • BALTIC & EAST COAST</div>
          <h2 className="big rv" style={{ '--d': '.06s' } as any}>Freight Market, Breathing</h2>
        </div>
        <div className="lms-live rv" style={{ '--d': '.12s' } as any}>
          <i className="dot" /> LIVE <span className="mono"><LiveClock /> IST</span>
        </div>
      </div>

      <div className="lms-grid">
        {indices.map((ix, k) => {
          const v = ix.value + jitter(k + 3);
          const up = ix.chg >= 0;
          return (
            <div key={ix.sym} className="lms-card rv" style={{ '--d': `${(k * 0.07).toFixed(2)}s` } as any}>
              <div className="row1">
                <b>{ix.sym}</b>
                <span className={`chg ${up ? 'up' : 'dn'}`}>{up ? '▲' : '▼'} {Math.abs(ix.chg + jitter(k) * 0.1).toFixed(2)}%</span>
              </div>
              <div className="nm">{ix.name}</div>
              <div className="val">{Math.round(v).toLocaleString('en-IN')}</div>
              <svg viewBox="0 0 120 34" className="spark" preserveAspectRatio="none">
                <path d={sparkPath(ix.series, 120, 34)} fill="none" stroke={ix.color} strokeWidth="1.8" />
              </svg>
            </div>
          );
        })}
      </div>

      <div className="lms-lower">
        <div className="lms-panel">
          <div className="p-title">East Coast Fixtures & Rates</div>
          <div className="lms-table">
            {RATES.map((r) => (
              <div key={r.route} className="tr">
                <span className="rt">{r.route}</span>
                <span className="cls">{r.cls}</span>
                <b className="rate">{r.rate}<em>{r.unit}</em></b>
                <span className={`chg ${r.chg >= 0 ? 'up' : 'dn'}`}>{r.chg >= 0 ? '+' : ''}{r.chg.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lms-panel">
          <div className="p-title">Port Congestion — Waiting Vessels</div>
          <div className="cg-list">
            {CONGESTION.map((c) => (
              <div key={c.port} className="cg-row">
                <span className="pn">{c.port}</span>
                <div className="bar">
                  <i style={{ width: `${(c.vessels / 26) * 100}%`, background: lvlColor[c.level] }} />
                </div>
                <span className="vv">{c.vessels}v</span>
                <span className="badge" style={{ color: lvlColor[c.level], borderColor: lvlColor[c.level] + '55', background: lvlColor[c.level] + '14' }}>{c.level}</span>
                <span className="wait mono">{c.wait}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .lms{position:relative;overflow:hidden}
        .lms-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:28px;flex-wrap:wrap}
        .lms-live{display:flex;align-items:center;gap:9px;font-size:11px;font-weight:800;letter-spacing:.14em;color:#16a34a;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:999px;padding:8px 16px}
        .lms-live .dot{width:8px;height:8px;border-radius:50%;background:#22c55e;animation:lmsPing 1.6s ease-out infinite}
        @keyframes lmsPing{0%{box-shadow:0 0 0 0 rgba(34,197,94,.55)}70%{box-shadow:0 0 0 9px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}
        .lms-live .mono{font-family:var(--mono);color:#15803d;letter-spacing:0}
        .lms-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}
        .lms-card{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:18px;padding:16px;transition:.45s cubic-bezier(.22,1,.36,1)}
        .lms-card:hover{transform:translateY(-4px);box-shadow:0 18px 36px rgba(4,30,51,.12);border-color:rgba(14,116,144,.3)}
        .lms-card .row1{display:flex;justify-content:space-between;align-items:center}
        .lms-card b{font-size:15px;letter-spacing:-.01em}
        .lms-card .nm{font-size:10.5px;color:#94a3b8;font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-top:2px}
        .lms-card .val{font-size:26px;font-weight:800;letter-spacing:-.03em;margin-top:8px;font-variant-numeric:tabular-nums}
        .lms-card .spark{width:100%;height:34px;margin-top:8px}
        .chg{font-size:10.5px;font-weight:800;border-radius:999px;padding:3px 8px}
        .chg.up{color:#16a34a;background:#f0fdf4}
        .chg.dn{color:#dc2626;background:#fef2f2}
        .lms-lower{display:grid;grid-template-columns:1.05fr .95fr;gap:16px;margin-top:16px}
        .lms-panel{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:18px;padding:20px}
        .p-title{font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#0e7490;margin-bottom:14px}
        .lms-table{display:flex;flex-direction:column}
        .tr{display:grid;grid-template-columns:1fr auto auto auto;gap:12px;align-items:center;padding:10px 6px;border-bottom:1px dashed rgba(15,23,42,.07);font-size:13px;transition:.3s}
        .tr:last-child{border-bottom:none}
        .tr:hover{background:#f8fafc;border-radius:10px}
        .tr .rt{color:#334155;font-weight:600}
        .tr .cls{font-size:10px;font-weight:800;color:#0e7490;background:#ecfeff;border:1px solid #cffafe;border-radius:999px;padding:3px 9px}
        .tr .rate{font-size:13.5px;text-align:right;font-variant-numeric:tabular-nums}
        .tr .rate em{font-style:normal;font-weight:500;color:#94a3b8;font-size:11px;margin-left:3px}
        .cg-list{display:flex;flex-direction:column;gap:11px}
        .cg-row{display:grid;grid-template-columns:92px 1fr 34px 70px 44px;gap:10px;align-items:center;font-size:12.5px}
        .cg-row .pn{font-weight:700;color:#334155}
        .cg-row .bar{height:8px;border-radius:99px;background:rgba(15,23,42,.06);overflow:hidden}
        .cg-row .bar i{display:block;height:100%;border-radius:99px;transition:width 1.2s cubic-bezier(.22,1,.36,1)}
        .cg-row .vv{font-family:var(--mono);font-size:11px;color:#64748b;text-align:right}
        .cg-row .badge{font-size:9px;font-weight:800;letter-spacing:.06em;border:1px solid;border-radius:999px;padding:2.5px 8px;text-align:center}
        .cg-row .wait{font-size:11px;color:#64748b;text-align:right}
        @media (max-width:1080px){.lms-grid{grid-template-columns:repeat(3,1fr)}.lms-lower{grid-template-columns:1fr}}
        @media (max-width:640px){.lms{padding:26px 18px !important}.lms-grid{grid-template-columns:repeat(2,1fr)}.cg-row{grid-template-columns:80px 1fr 30px 60px 38px;font-size:11.5px}}
      ` }} suppressHydrationWarning />
    </div>
  );
}
