'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
// Reset: MobileMenu was removed from this page. Component kept at ./components/MobileMenu.
// import MobileMenu from './components/MobileMenu';
import { useRouter } from 'next/navigation';


import SectionNav from './components/SectionNav';
import { VoyageBackground } from './components/voyage/VoyageHero';
import { USD_TO_INR, PRICING_PLANS } from '@/shared/constants/maritime';

// ---------------------------------------------------------------------------
// Pricing — full-screen maritime subscription page (its own fixed layer,
// 100vw × 100dvh; the page never scrolls — only the plan-cards area scrolls).
// Background: the exact same VoyageBackground as every other page; scrolling
// the plan-cards area drives its voyage 0→1 (same feel as Market/About).
// Standard app topbar (.nav) on top; $/₹ toggle fixed top-left underneath,
// only on this page. Continue is the only route exit.
// ---------------------------------------------------------------------------

const FX = USD_TO_INR;

type PlanId = 'day' | 'starter' | 'pro' | 'enterprise';

interface Plan {
  id: PlanId;
  name: string;
  usd: number;               // monthly base price (Day Pass = per-day price)
  per: 'day' | 'mo';
  desc: string;
  popular?: boolean;
  features: string[];
}

// One shared pricing table for Home and the after-login checkout.
const PLANS: Plan[] = PRICING_PLANS.map(({ id, name, usd, per, desc, popular, features }) => ({ id, name, usd, per, desc, popular, features }));

function fmt(usd: number, per: 'day' | 'mo', cur: 'usd' | 'inr', bill: 'mo' | 'yr') {
  // Day Pass ignores billing cycles. Monthly plans: annual = 10x monthly (2 months free).
  const amount = per === 'day' ? usd : bill === 'mo' ? usd : usd * 10;
  const suffix = per === 'day' ? '/day' : bill === 'mo' ? '/mo' : '/yr';
  if (cur === 'usd') return { main: `$${amount}`, suffix };
  return { main: `₹${Math.round(amount * FX).toLocaleString('en-IN')}`, suffix };
}

export default function PricingPage() {
  const router = useRouter();
  const [cur, setCur] = useState<'usd' | 'inr'>('usd');
  const [bill, setBill] = useState<'mo' | 'yr'>('mo');
  const [sel, setSel] = useState<PlanId>('pro'); // Professional preferred, selected by default
  const [signedAs, setSignedAs] = useState<string | null>(null);
  
  const plansRef = useRef<HTMLDivElement | null>(null);
  const voyageRef = useRef<any>(null);

  // The page is a fixed 100dvh layer — lock body scroll while mounted.
  // useLayoutEffect: the signed-in line is in the DOM before first paint, so it
  // never pops in afterwards (no layout shift / flicker on entry).
  useLayoutEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    try {
      const u = localStorage.getItem('freightiq_user');
      if (u) {
        const p = JSON.parse(u);
        const nm = p?.name || p?.displayName || p?.email;
        if (nm) setSignedAs(nm);
      }
    } catch { /* preview / not signed in */ }
    return () => { document.body.style.overflow = prev; };
  }, []);

  // The page itself never scrolls — scrolling the plan-cards area drives the
  // homepage background's voyage 0→1 exactly like the other pages' bodies do.
  // The writer below EASES progress toward the scroll target (~0.35 s glide):
  // without it a fast scroll jump slams the ocean into a new frame and the
  // waterline band appears to flicker.
  useEffect(() => {
    const el = plansRef.current;
    if (!el) return;
    let desired = 0, current = 0, raf = 0;
    const tick = () => {
      const v = voyageRef.current;
      current += (desired - current) * 0.12;
      if (Math.abs(desired - current) < 0.0005) current = desired;
      try { v?.setProgress?.(current); } catch { /* boot race */ }
      raf = requestAnimationFrame(tick);
    };
    const drive = () => {
      const max = el.scrollHeight - el.clientHeight;
      desired = max > 12 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
    };
    drive();
    current = desired;
    raf = requestAnimationFrame(tick);
    el.addEventListener('scroll', drive, { passive: true });
    return () => { el.removeEventListener('scroll', drive); cancelAnimationFrame(raf); };
  }, []);

  // Stable identity (useCallback) — an inline arrow would change every render and the
  // background's effect depends on it, tearing down + rebuilding the whole ocean canvas
  // on every click (plan select, billing, currency). Memoized: the background mounts once.
  const handleVoyageReady = useCallback((v: any) => {
    voyageRef.current = v;
    if (v) { try { v.setProgress(0); } catch { /* boot race */ } }
  }, []);

  const go = (path: string) => router.push(path);

  // Every Continue button leads to the login page. The chosen plan is stashed so the
  // real auth flow can resume checkout after sign-in once it is connected.
  const onContinue = (id: PlanId) => {
    setSel(id);
    try { localStorage.setItem('freightiq_pending_plan', id); } catch { /* preview */ }
    router.push('/login');
  };

  return (
    <div className="pp">
      {/* ---------------- homepage ocean background (same as the rest of the app) ---------------- */}
      <VoyageBackground onReady={handleVoyageReady} />

      {/* ---------------- the exact same app topbar as every other page ---------------- */}
      <header className="nav" style={{ background: 'transparent', boxShadow: 'none', backdropFilter: 'none', border: 'none' }}>
        <div className="brand" onClick={() => router.push('/')} style={{ cursor: 'pointer' }} role="link" aria-label="Home">
          <div className="mark">S</div>
          <div><h1>Saarthi</h1><p>MARITIME INTELLIGENCE</p></div>
        </div>
        <SectionNav current="pricing" />
        <div className="navcta" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <a className="btn ghost" onClick={(e) => { e.preventDefault(); router.push('/login'); }} href="/login">Sign In</a>
          <button className="btn solid" onClick={() => { let user = null, remember = null; try { user = localStorage.getItem('freightiq_user'); remember = localStorage.getItem('freightiq_remember'); } catch { /* preview */ } if (!user || remember !== 'true') router.push('/login'); else go('/dashboard'); }}>Get Started →</button>
        </div>
      </header>

      {/* ---------------- $/₹ toggle — fixed top-left (under the nav), only here ---------------- */}
      <div className="fxwrap">
        <div className="fx" role="group" aria-label="Currency">
          <button className={cur === 'usd' ? 'on' : ''} onClick={() => setCur('usd')}>$ Dollar</button>
          <button className={cur === 'inr' ? 'on' : ''} onClick={() => setCur('inr')}>₹ Rupee</button>
        </div>
        <div className="fxrate">$1 = ₹{FX}</div>
      </div>

      {/* ---------------- content ---------------- */}
      <div className="pp-content">
        <div className="pp-head">
          {signedAs && <div className="pp-who">Signed in as {signedAs} · Shipper · Bulk Cargo Buyer</div>}
          <h1 className="pp-title">Simple, transparent pricing</h1>
          <p className="pp-sub">Select a plan. Continue only when you are ready.</p>
          <p className="pp-sub">Smallest to largest: Day Pass, Starter, Professional, Enterprise.</p>
        </div>

        <div className="billpill" role="group" aria-label="Billing period">
          <button className={bill === 'mo' ? 'on' : ''} onClick={() => setBill('mo')}>Monthly</button>
          <button className={bill === 'yr' ? 'on' : ''} onClick={() => setBill('yr')}>Annual</button>
        </div>

        <div className="plans" role="listbox" aria-label="Subscription plans" ref={plansRef}>
          {PLANS.map((p) => {
            const price = fmt(p.usd, p.per, cur, bill);
            const active = sel === p.id;
            return (
              <div
                key={p.id}
                role="option"
                aria-selected={active}
                className={`card ${active ? 'active' : ''}`}
                onClick={() => setSel(p.id)}
              >
                {p.popular && <div className="pop">★ Most Popular</div>}
                <div className="cardname">
                  <span>{p.name.toUpperCase()}</span>
                  {active && <span className="selchip">Selected</span>}
                </div>
                <div className="priceline">
                  <span className="price">{price.main}</span>
                  <span className="persuffix">{p.per === 'day' ? 'per day' : bill === 'mo' ? 'per month' : 'per year'}</span>
                </div>
                {p.per === 'mo' && bill === 'yr' && <div className="billnote">billed annually — 2 months free</div>}
                {cur === 'inr' && <div className="px">= ${p.usd}{p.per === 'mo' && bill === 'yr' ? ' ×10' : ''} × ₹{FX}</div>}
                <p className="desc">{p.desc}</p>
                <ul className="feats">
                  {p.features.map((f) => <li key={f}><span className="ck">✓</span>{f}</li>)}
                </ul>
                <button
                  className={`cont ${p.popular ? 'hot' : ''}`}
                  onClick={(e) => { e.stopPropagation(); onContinue(p.id); }}
                >
                  Continue with {p.name}
                </button>
              </div>
            );
          })}
        </div>
      </div>
<style dangerouslySetInnerHTML={{ __html: `
        .pp{position:fixed;inset:0;width:100vw;height:100dvh;overflow:hidden;color:#f4f8fc;font-family:inherit;animation:ppIn .4s cubic-bezier(.22,1,.36,1) both}
        @keyframes ppIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        /* ---------------- $/₹ toggle — fixed top-left, below the topbar, only on this page ---------------- */
        .fxwrap{position:fixed;top:86px;left:24px;z-index:65;display:flex;flex-direction:column;gap:7px;align-items:flex-start}
        .fx{display:flex;background:rgba(30,46,68,.62);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:4px;backdrop-filter:blur(10px);box-shadow:0 10px 30px rgba(3,10,22,.35)}
        .fx button{border:0;background:transparent;color:rgba(235,242,250,.78);font-size:12.5px;font-weight:800;padding:8px 16px;border-radius:999px;cursor:pointer;transition:.3s}
        .fx button.on{background:#fff;color:#1f2d40;box-shadow:0 6px 16px rgba(0,0,0,.28)}
        .fxrate{font-size:11.5px;font-weight:800;color:rgba(255,255,255,.9);background:rgba(14,116,144,.5);border:1px solid rgba(255,255,255,.22);padding:5px 12px;border-radius:999px;backdrop-filter:blur(8px);letter-spacing:.02em}
        @media (max-width:900px){.fxwrap{top:80px;left:14px}}
        /* ---------------- shared topbar (same as Market/About) ---------------- */
        .nav{position:fixed;top:0;left:0;right:0;z-index:60;padding:14px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px;background:transparent;box-shadow:none;backdrop-filter:none;border:none}
        .brand{display:flex;align-items:center;gap:12px}
        .brand .mark{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#0e7490,#06b6d4);display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;font-size:18px;box-shadow:0 10px 26px rgba(14,116,144,.35)}
        .brand h1{font-size:16px;font-weight:800;line-height:1;margin:0;letter-spacing:-.02em;color:#0f172a}
        .brand p{margin:3px 0 0;font-size:11px;color:#0e7490;letter-spacing:.15em;font-weight:800}
        .btn{font-size:13px;padding:11px 20px;border-radius:999px;font-weight:600;text-decoration:none;border:1px solid transparent;transition:.4s cubic-bezier(.22,1,.36,1);position:relative;overflow:hidden;cursor:pointer;appearance:none;-webkit-appearance:none;font-family:inherit;line-height:1.1;display:inline-flex;align-items:center;justify-content:center;gap:8px}
        .btn:focus-visible{outline:3px solid rgba(14,116,144,.45);outline-offset:2px}
        .btn.ghost{background:rgba(255,255,255,.85);border-color:rgba(15,23,42,.10);color:#475569;backdrop-filter:blur(8px)}
        .btn.ghost:hover{transform:translateY(-1px);box-shadow:0 12px 26px rgba(4,30,51,.14)}
        .btn.solid{background:linear-gradient(135deg,#0e7490,#0891b2);color:#fff;font-weight:700;box-shadow:0 12px 30px rgba(14,116,144,.30)}
        .btn.solid:hover{transform:translateY(-2px) scale(1.02);box-shadow:0 18px 40px rgba(14,116,144,.4)}
        @media (max-width:900px){.nav{padding:12px 14px;gap:8px}.brand .mark{width:34px;height:34px;border-radius:10px;font-size:16px}.brand h1{font-size:14px}.brand p{font-size:9.5px;letter-spacing:.12em}.btn{padding:9px 15px;font-size:12px;white-space:nowrap}}
        /* ---------------- content ---------------- */
        .pp-content{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;padding:88px 24px 14px}
        .pp-head{text-align:center;margin-bottom:1.4vh}
        .pp-who{font-size:12.5px;font-weight:700;color:rgba(255,255,255,.85);letter-spacing:.03em;margin-bottom:6px}
        .pp-title{font-size:clamp(28px,4.2vh,44px);font-weight:800;letter-spacing:-.02em;margin:0 0 8px;text-shadow:0 4px 26px rgba(4,14,30,.35)}
        .pp-sub{font-size:clamp(11.5px,1.85vh,15.5px);color:rgba(238,244,250,.88);margin:2px 0;text-shadow:0 2px 12px rgba(4,14,30,.55)}
        .billpill{display:flex;background:rgba(30,46,68,.65);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:4px;margin:1.2vh 0 1vh;backdrop-filter:blur(10px)}
        .billpill button{border:0;background:transparent;color:rgba(235,242,250,.75);font-size:13.5px;font-weight:700;padding:9px 26px;border-radius:999px;cursor:pointer;transition:.3s}
        .billpill button.on{background:#fff;color:#1f2d40;box-shadow:0 6px 16px rgba(0,0,0,.28)}
        .plans{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:20px;max-width:1440px;width:100%;flex:1 1 auto;min-height:0;overflow-y:auto;padding:14px 6px 10px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.35) transparent}
        .plans::-webkit-scrollbar{width:5px}
        .plans::-webkit-scrollbar-thumb{background:rgba(255,255,255,.3);border-radius:8px}
        .card{position:relative;width:min(314px,88vw);display:flex;flex-direction:column;text-align:left;background:rgba(13,24,40,.82);border:1px solid rgba(255,255,255,.10);border-radius:22px;padding:26px 24px 22px;backdrop-filter:blur(18px) saturate(.85);box-shadow:0 26px 60px rgba(3,10,22,.45);cursor:pointer;transition:.35s cubic-bezier(.22,1,.36,1)}
        .card:hover{transform:translateY(-4px);border-color:rgba(125,211,252,.35)}
        .card.active{border-color:#7dd3fc;background:rgba(10,28,44,.90);box-shadow:0 30px 70px rgba(3,10,22,.55),0 0 0 1.5px #7dd3fc inset}
        .pop{position:absolute;top:-13px;right:18px;background:#b8f4ff;color:#122a3d;font-size:11px;font-weight:800;padding:5px 12px;border-radius:10px;border:1px solid rgba(18,42,61,.15);box-shadow:0 8px 18px rgba(3,10,22,.4)}
        .cardname{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:800;letter-spacing:.14em;color:#9fe3f5}
        .selchip{font-family:var(--mono),monospace;font-size:10.5px;letter-spacing:.04em;background:#7dd3fc;color:#0f2436;padding:4px 12px;border-radius:8px;font-weight:800}
        .priceline{display:flex;align-items:flex-end;gap:12px;margin:16px 0 4px}
        .price{font-size:52px;font-weight:800;letter-spacing:-.03em;line-height:.95;color:#fff}
        .persuffix{font-size:14px;color:rgba(226,236,246,.65);padding-bottom:7px}
        .billnote{font-size:11px;color:#8fd8c9;font-weight:700;margin-top:-2px}
        .px{font-size:10.5px;font-family:var(--mono),monospace;color:rgba(255,255,255,.55);margin-top:2px}
        .desc{font-size:13.5px;color:rgba(226,236,246,.8);margin:12px 0 14px;line-height:1.5;min-height:40px}
        .feats{list-style:none;margin:0 0 20px;padding:0;display:flex;flex-direction:column;gap:11px}
        .feats li{display:flex;align-items:center;gap:10px;font-size:13.5px;color:rgba(235,243,250,.9)}
        .feats .ck{color:#7dd3fc;font-weight:900;font-size:14px}
        .cont{margin-top:auto;width:100%;border:0;border-radius:14px;padding:15px 10px;font-size:14.5px;font-weight:800;color:#fff;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.12);cursor:pointer;transition:.3s}
        .cont:hover{background:rgba(255,255,255,.18)}
        .card.active .cont{background:rgba(125,211,252,.18);border-color:rgba(125,211,252,.4)}
        .cont.hot{background:linear-gradient(180deg,#b8f4ff,#7ce3f9);color:#123243;border-color:transparent;box-shadow:0 12px 28px rgba(124,227,249,.3)}
        .cont.hot:hover{filter:brightness(1.06)}
        @media (max-width:920px){
          .price{font-size:44px}
          .card{padding:22px 20px 18px}
        }
        @media (max-width:520px){ .fx button{padding:7px 12px;font-size:12px} .price{font-size:38px} }
      ` }} suppressHydrationWarning />
    </div>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import MobileMenu from './components/MobileMenu';
// import { USD_TO_INR, PRICING_PLANS } from '@/shared/constants/maritime';
// const FX = USD_TO_INR;
// const PLANS: Plan[] = PRICING_PLANS.map(({ id, name, usd, per, desc, popular, features }) => ({ id, name, usd, per, desc, popular, features }));
// const [signedRole, setSignedRole] = useState<string>('');
// const side = p?.side === 'owner' ? 'Ship Owner' : p?.side === 'shipper' ? 'Shipper' : '';
// const role = typeof p?.role === 'string' ? p.role : '';
// setSignedRole([side, role].filter(Boolean).join(' · '));
// <MobileMenu />
// {signedAs && <div className="pp-who">Signed in as {signedAs}{signedRole ? ` · ${signedRole}` : ''}</div>}
// @media (max-width:900px){.nav{padding:12px 14px;gap:8px}.brand .mark{width:34px;height:34px;border-radius:10px;font-size:16px}.brand h1{font-size:14px}.brand p{font-size:9.5px;letter-spacing:.12em}.btn{padding:9px 15px;font-size:12px;white-space:nowrap}.pp-content{padding-top:168px}}
// .plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));align-content:flex-start;gap:20px;max-width:1440px;width:100%;flex:1 1 auto;min-height:0;overflow-y:auto;padding:14px 6px 10px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.35) transparent}
// .card{position:relative;width:100%;min-width:0;max-width:360px;justify-self:center;display:flex;flex-direction:column;text-align:left;background:rgba(13,24,40,.82);border:1px solid rgba(255,255,255,.10);border-radius:22px;padding:26px 24px 22px;backdrop-filter:blur(18px) saturate(.85);box-shadow:0 26px 60px rgba(3,10,22,.45);cursor:pointer;transition:.35s cubic-bezier(.22,1,.36,1)}
// @media (max-width:900px){ .pp-content{padding-top:168px} }
