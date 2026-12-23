'use client';

// ---------------------------------------------------------------------------
// About Us — who Saarthi is, what we believe, in numbers.
// ---------------------------------------------------------------------------

const STATS = [
  { v: '8', l: 'East Coast ports modelled' },
  { v: '4', l: 'Vessel classes in the engine' },
  { v: '5', l: 'Intelligence layers unified' },
  { v: '24×7', l: 'Market & congestion watch' },
];

const PILLARS = [
  { t: 'Born on the Bay of Bengal', d: 'Built around Indian East Coast trades first — Paradip, Dhamra, Vizag, Haldia, Kakinada — where draft, monsoon and congestion change everything.', i: '⚓' },
  { t: 'Explainable over magical', d: 'Every forecast ships with its drivers. If we can’t show why the model says WAIT, we don’t show the model.', i: '🔍' },
  { t: 'Operators, not observers', d: 'Designed with charterers and fixture operators, tuned for the decision window between market open and cargo recall.', i: '🧭' },
];

export default function AboutUsSection() {
  return (
    <div className="glass about" style={{ padding: '52px 48px' }}>
      <div className="about-grid">
        <div>
          <div className="kicker rv">ABOUT US</div>
          <h2 className="big rv" style={{ '--d': '.06s' } as any}>The Trust Layer<br />for Maritime.</h2>
          <p className="lead rv" style={{ '--d': '.12s', marginTop: 16 } as any}>
            Saarthi turns scattered market noise — Baltic prints, port congestion, monsoon windows,
            bunker spreads — into one clear charter decision. We started on India’s East Coast because
            it is the hardest coastline to get right, and the most rewarding when you do.
          </p>
          <div className="about-stats rv" style={{ '--d': '.18s' } as any}>
            {STATS.map((s) => (
              <div key={s.l}>
                <b>{s.v}</b>
                <span>{s.l}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="about-pillars">
          {PILLARS.map((p, i) => (
            <div key={p.t} className="pillar rv x" style={{ '--d': `${(0.08 + i * 0.08).toFixed(2)}s` } as any}>
              <div className="pi">{p.i}</div>
              <div>
                <b>{p.t}</b>
                <p>{p.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .about-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:center}
        .about-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:34px}
        .about-stats>div{background:linear-gradient(135deg,#f0f9ff,#fff);border:1px solid #dbeafe;border-radius:16px;padding:14px 12px;text-align:center;transition:.4s cubic-bezier(.22,1,.36,1)}
        .about-stats>div:hover{transform:translateY(-3px);box-shadow:0 12px 26px rgba(14,116,144,.14)}
        .about-stats b{display:block;font-size:24px;font-weight:800;letter-spacing:-.03em;color:#0e7490}
        .about-stats span{display:block;font-size:10px;font-weight:700;color:#64748b;margin-top:4px;line-height:1.4}
        .about-pillars{display:flex;flex-direction:column;gap:14px}
        .pillar{display:flex;gap:16px;align-items:flex-start;background:rgba(255,255,255,.95);border:1px solid rgba(15,23,42,.08);border-radius:18px;padding:20px;transition:.45s cubic-bezier(.22,1,.36,1)}
        .pillar:hover{transform:translateX(-6px);box-shadow:0 18px 38px rgba(4,30,51,.13);border-color:rgba(14,116,144,.28)}
        .pillar .pi{width:46px;height:46px;border-radius:14px;background:linear-gradient(135deg,#f0f9ff,#e0f2fe);display:flex;align-items:center;justify-content:center;font-size:20px;flex:none}
        .pillar b{font-size:15.5px;letter-spacing:-.01em}
        .pillar p{font-size:13px;color:#64748b;line-height:1.6;margin:5px 0 0}
        @media (max-width:960px){.about-grid{grid-template-columns:1fr}.about{padding:30px 22px !important}.about-stats{grid-template-columns:repeat(2,1fr)}}
      ` }} suppressHydrationWarning />
    </div>
  );
}
