'use client';
import SectionNav from './components/SectionNav';
// Reset: MobileMenu was removed from this page. Component kept at ./components/MobileMenu.
// import MobileMenu from './components/MobileMenu';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { VoyageBackground } from './components/voyage/VoyageHero';
import PageTransition from '@/frontend/components/PageTransition';
import LiveMarketSection from './components/LiveMarketSection';



// ---------------------------------------------------------------------------
// Market page — part of the HOME module. Live Market (Baltic & East Coast)
// lives here instead of the home scroll; About Us has its own page (/about).
// Reached via the "Market" button in the home nav (top-left of the links).
// ---------------------------------------------------------------------------


export default function MarketPage() {
  const router = useRouter();
  
  // Reveal-on-scroll observer (own copy — HomePage's one only exists on '/').
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.rv').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Legacy links: /market#about moved to its own page (/about).
  useEffect(() => {
    if (window.location.hash === '#about') router.replace('/about');
  }, [router]);

  const handleNavigation = (path: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    router.push(path);
  };

  // Cross-part session gate — signed-in visitors open the dashboard, everyone
  // else is sent to the sign-in route (INTERACTION.md §2).
  const handleLaunch = () => {
    let ready = false;
    try {
      ready = !!localStorage.getItem('freightiq_user') && localStorage.getItem('freightiq_remember') === 'true';
    } catch { ready = false; }
    router.push(ready ? '/dashboard' : '/login');
  };

  return (
    <>
      <PageTransition>
      <VoyageBackground />

      <header className="nav" style={{ background: 'transparent', boxShadow: 'none', backdropFilter: 'none', border: 'none' }}>
        <div className="brand" onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
          <div className="mark">S</div>
          <div><h1>Saarthi</h1><p>MARITIME INTELLIGENCE</p></div>
        </div>
        <SectionNav current="market" />
        <div className="navcta" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <a className="btn ghost" onClick={(e) => handleNavigation('/login', e as any)} href="/login">Sign In</a>
          <button className="btn solid" onClick={handleLaunch}>Get Started →</button>
        </div>
      </header>

      <main className="relative z-10">
        <section id="market" style={{ paddingTop: 148 }}>
          <div className="wrap">
            <LiveMarketSection />
          </div>
        </section>

        <footer>
          <div className="fbot" style={{ marginTop: 0 }}>
            <span>©2026 Saarthi Maritime Intelligence • Market • Built for Indian East Coast</span>
            <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><i style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }}></i> OPERATIONAL • All systems normal • Bay of Bengal • 7 Ports</span>
          </div>
        </footer>
      </main>
<style dangerouslySetInnerHTML={{ __html: `
        :root{--ink:#0f172a;--teal:#0e7490;--slate:#475569;--mute:#64748b;--line:rgba(15,23,42,.10);--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--glass:rgba(255,255,255,.84);--shadow:0 30px 80px rgba(4,30,51,.20);--ease:cubic-bezier(.22,1,.36,1)}
        .nav{position:fixed;top:0;left:0;right:0;z-index:40;padding:14px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px;background:transparent !important;box-shadow:none !important;backdrop-filter:none !important;border:none !important}
        .brand{display:flex;align-items:center;gap:12px}
        .brand .mark{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#0e7490,#06b6d4);display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;font-size:18px;box-shadow:0 10px 26px rgba(14,116,144,.35)}
        .brand h1{font-size:16px;font-weight:800;line-height:1;margin:0;letter-spacing:-.02em}
        .brand p{margin:3px 0 0;font-size:11px;color:#0e7490;letter-spacing:.15em;font-weight:800}
        .btn{font-size:13px;padding:11px 20px;border-radius:999px;font-weight:600;text-decoration:none;border:1px solid transparent;transition:.4s var(--ease);position:relative;overflow:hidden;cursor:pointer;appearance:none;-webkit-appearance:none;font-family:inherit;line-height:1.1;display:inline-flex;align-items:center;justify-content:center;gap:8px}
        .btn:focus-visible{outline:3px solid rgba(14,116,144,.45);outline-offset:2px}
        .btn.ghost{background:rgba(255,255,255,.85);border-color:rgba(15,23,42,.10);color:var(--slate);backdrop-filter:blur(8px)}
        .btn.ghost:hover{transform:translateY(-1px);box-shadow:0 12px 26px rgba(4,30,51,.14)}
        .btn.solid{background:linear-gradient(135deg,#0e7490,#0891b2);color:#fff;font-weight:700;box-shadow:0 12px 30px rgba(14,116,144,.30)}
        .btn.solid:hover{transform:translateY(-2px) scale(1.02);box-shadow:0 18px 40px rgba(14,116,144,.4)}
        main{position:relative;z-index:2}
        section{padding:64px 24px}
        .wrap{max-width:1280px;margin:0 auto}
        /* shared panel/typography utilities (own copy for this page) */
        .glass{background:rgba(255,255,255,.94);border:1px solid rgba(255,255,255,.75);border-radius:28px;padding:56px;box-shadow:var(--shadow)}
        .glass.soft{background:rgba(255,255,255,.88);padding:32px}
        .kicker{font-size:11px;color:var(--teal);letter-spacing:.2em;font-weight:800}
        h2.big{font-size:clamp(30px,4.4vw,46px);font-weight:800;line-height:1.02;letter-spacing:-.035em;margin:14px 0 0}
        .center{text-align:center;margin-bottom:52px}
        p.lead{color:var(--slate);line-height:1.65;font-size:15.5px}
        .rv{opacity:0;transform:translateY(30px);filter:blur(10px);transition:opacity 1s var(--ease) var(--d,0s),transform 1s var(--ease) var(--d,0s),filter 1s var(--ease) var(--d,0s)}
        .rv.x{transform:translateX(46px)}
        .rv.zoom{transform:scale(.94) translateY(22px)}
        .rv.in,.in .rv{opacity:1;transform:none;filter:none}
        footer{position:relative;z-index:2;background:linear-gradient(180deg,rgba(9,20,36,.94),rgba(6,14,26,.98));color:#94a3b8;padding:26px 24px;backdrop-filter:blur(12px);margin-top:40px}
        .fbot{max-width:1280px;margin:0 auto;display:flex;justify-content:space-between;gap:12px;font-size:11px;flex-wrap:wrap}
        @media (max-width:900px){.nav{padding:12px 14px;gap:8px}.brand .mark{width:34px;height:34px;border-radius:10px;font-size:16px}.brand h1{font-size:14px}.brand p{font-size:9.5px;letter-spacing:.12em}.btn{padding:9px 15px;font-size:12px;white-space:nowrap}}
      ` }} suppressHydrationWarning />
      </PageTransition>
    </>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import MobileMenu from './components/MobileMenu';
// <MobileMenu />
