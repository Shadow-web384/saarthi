'use client';
import SectionNav from './components/SectionNav';
// Reset: MobileMenu was removed from this page. Component kept at ./components/MobileMenu.
// import MobileMenu from './components/MobileMenu';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import VoyageHero, { VoyageBackground } from './components/voyage/VoyageHero';
import PageTransition from '@/frontend/components/PageTransition';
import EastCoastPortMap from './components/EastCoastPortMap';



// Saarthi — home, live market, prices and about (one app).



export default function HomePage() {
  const router = useRouter();
  const pipeFillRef = useRef<HTMLDivElement>(null);
  const vesselsSectionRef = useRef<HTMLElement>(null);
  const vesselsListRef = useRef<HTMLDivElement>(null);
  
  const handleNavigation = (path: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    router.push(path);
  };

  useEffect(() => {
    const pipe = document.getElementById('pipe');
    const pipeFill = pipeFillRef.current;
    const steps = Array.from(document.querySelectorAll('.step')) as HTMLElement[];
    const wfs = Array.from(document.querySelectorAll('.wf')) as HTMLElement[];
    const pxs = Array.from(document.querySelectorAll('[data-parallax]')) as HTMLElement[];
    const gauges = Array.from(document.querySelectorAll('[data-gauge]')) as HTMLElement[];

    const io = new IntersectionObserver((entries)=>{
      entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0, rootMargin: '0px 0px 10% 0px' });
    document.querySelectorAll('.rv').forEach(el=>io.observe(el));

    const io2 = new IntersectionObserver((entries)=>{
      entries.forEach(en=>{ if(!en.isIntersecting) return; const el=en.target as HTMLElement; el.style.width = el.getAttribute('data-gauge')+'%'; io2.unobserve(el); });
    }, { threshold: 0.35 });
    gauges.forEach(g=>io2.observe(g));

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
      if (pipe && pipeFill) {
        const pr = pipe.getBoundingClientRect();
        const vh = window.innerHeight;
        const pct = Math.min(100, Math.max(0, (vh*0.68 - pr.top)/pr.height*100));
        pipeFill.style.height = pct.toFixed(1)+'%';
        const center = vh*0.42;
        steps.forEach(s=>{ const sr=s.getBoundingClientRect(); s.classList.toggle('active', sr.top<center && sr.bottom>center-120); });
      }
      wfs.forEach(w=>{
        const wr=w.getBoundingClientRect();
        if(wr.top < window.innerHeight*0.72 && wr.bottom>0 && !w.classList.contains('on')){
          w.classList.add('on');
          const sc=w.querySelector('.scan i') as HTMLElement;
          if(sc) setTimeout(()=>{ sc.style.width='100%'; }, 140);
        }
      });
      const vh2 = window.innerHeight;
      pxs.forEach(el=>{
        const r=el.getBoundingClientRect();
        if(r.bottom<-260 || r.top>vh2+260) return;
        const speed=parseFloat(el.getAttribute('data-parallax')||'0.06');
        (el as any).style.translate = '0 '+((r.top + r.height/2 - vh2/2)*-speed).toFixed(2)+'px';
      });

      const vSec = vesselsSectionRef.current;
      const vList = vesselsListRef.current;
      if (vSec && vList) {
        const rect = vSec.getBoundingClientRect();
        const vh = window.innerHeight;
        const total = vSec.offsetHeight - vh;
        const progress = Math.min(1, Math.max(0, -rect.top / total));
        const container = vList.parentElement as HTMLElement | null;
        const containerH = container ? container.clientHeight : vh * 0.6;
        const trackHeight = vList.scrollHeight;
        const maxTranslate = Math.max(0, trackHeight - containerH + 48);
        vList.style.transform = `translate3d(0, ${-progress * maxTranslate}px, 0)`;
        const cards = vList.querySelectorAll('.vc');
        const idx = Math.min(cards.length-1, Math.floor(progress * cards.length));
        (vList as any)._lastIdx = (vList as any)._lastIdx ?? -1;
        if ((vList as any)._lastIdx !== idx) {
          (vList as any)._lastIdx = idx;
          cards.forEach((card, i)=>{
            const el=card as HTMLElement;
            if(i===idx){
              el.style.transform='scale(1.02)';
              el.style.borderColor='rgba(14,116,144,.35)';
              el.style.boxShadow='0 32px 62px rgba(4,30,51,.20)';
              el.style.opacity='1';
            } else {
              const dist=Math.abs(i-idx);
              el.style.transform=`scale(${1 - dist*0.05})`;
              el.style.borderColor='rgba(15,23,42,.08)';
              el.style.boxShadow='none';
              el.style.opacity=dist>1 ? '0.6' : '0.9';
            }
          });
        }
      }

        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return ()=>{ window.removeEventListener('scroll', onScroll); io.disconnect(); io2.disconnect(); };
  }, []);

  const scrollToId = (id: string) => {
    const el=document.getElementById(id);
    if(!el) return;
    const top=el.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  // Cross-part session gate — the Auth part writes freightiq_user /
  // freightiq_remember and the Dashboard part reads the same keys
  // (INTERACTION.md §2). Signed-in visitors go straight to the workspace;
  // everyone else is sent to the sign-in route first.
  const signedIn = () => {
    try {
      const user = localStorage.getItem('freightiq_user');
      const remember = localStorage.getItem('freightiq_remember');
      return !!user && remember === 'true';
    } catch { return false; }
  };

  const goGated = (path: string) => router.push(signedIn() ? path : '/login');

  const handleLaunch = () => goGated('/dashboard');

  const handleCapability = (path: string) => goGated(path);

  return (
    <>
      <PageTransition>
      <VoyageBackground />

      <header className="nav" id="nav" style={{background:'transparent', boxShadow:'none', backdropFilter:'none', border:'none'}}>
        <div className="brand" onClick={()=>window.scrollTo({top:0, behavior:'smooth'})} style={{cursor:'pointer'}}>
          <div className="mark">S</div>
          <div><h1>Saarthi</h1><p>MARITIME INTELLIGENCE</p></div>
        </div>
        <SectionNav current="home" />
        <div className="navcta" style={{display:'flex', gap:10, alignItems:'center'}}>
          <a className="btn ghost" onClick={(e)=>handleNavigation('/login', e as any)} href="/login">Sign In</a>
          <button className="btn solid" onClick={handleLaunch}>Get Started →</button>
        </div>
      </header>

      <main className="relative z-10">
        <VoyageHero
          eyebrow="MARITIME FREIGHT INTELLIGENCE • EAST INDIA COAST"
          titleTop="FROM CARGO"
          titleAccent="TO CHARTER."
          description="The complete intelligence layer for bulk cargo operations. Forecast rates, optimize vessels, and make charter decisions with confidence. Paradip 17.5m • Dhamra 18m • Vizag 16.5m."
          primary={{ label: 'Explore Platform ↓', href: '#platform' }}
          secondary={{ label: 'Live Market', href: '/market' }}
          onPrimaryClick={(e)=>{ e.preventDefault(); scrollToId('platform'); }}
          onSecondaryClick={(e)=>handleNavigation('/market', e as any)}
          trust="THE TRUST LAYER FOR MARITIME • FROM PORT TO PORT"
        />

        <section id="platform">
          <div className="wrap">
            <div className="glass">
              <div className="two">
                <div>
                  <div className="kicker rv">PLATFORM CAPABILITIES</div>
                  <h2 className="big rv" style={{'--d':'.06s'} as any}>Five Intelligence<br/>Layers,<br/><span className="wipe">One Decision.</span></h2>
                  <p className="lead rv" style={{'--d':'.12s', marginTop:20} as any}>Unified data from freight markets, vessel operations, port infrastructure, and weather systems into a single decision framework. Indian East Coast optimized.</p>
                  <div className="tick-list rv" style={{'--d':'.18s'} as any}>
                    <span className="rv" style={{'--d':'.22s'} as any}>✓ Predictive, not reactive</span>
                    <span className="rv" style={{'--d':'.28s'} as any}>✓ Multi-source intelligence</span>
                    <span className="rv" style={{'--d':'.34s'} as any}>✓ Explainable recommendations</span>
                    <span className="rv" style={{'--d':'.40s'} as any}>✓ Paradip • Dhamra • Vizag • Haldia</span>
                  </div>
                </div>
                <div id="dsList">
                  {[
                    {t:'Freight Intelligence', d:'Real-time BDI, market trends, and pricing analytics', path:'/dashboard', icon: <path d="M3.5 20.5V4 M3.5 20.5h17 M7 16.5l3.6-4.6 2.8 2.6L20 7.4 M20 11V7.4h-3.6"/>},
                    {t:'Vessel Analytics', d:'Fleet performance, capacity, and operational metrics', path:'/dashboard/routes', icon: <><path d="M12 8.2V21"/><circle cx="12" cy="4.6" r="2.1"/><path d="M6 11.4h12"/><path d="M4 14.6c1.4 3.6 4.4 5.8 8 5.8s6.6-2.2 8-5.8"/></>},
                    {t:'Port Operations', d:'Congestion, draft limits, and berth availability', path:'/dashboard/ports', icon: <><path d="M3 21h18"/><path d="M5.5 21V8.5h10"/><path d="M5.5 8.5h15.5"/><path d="M11 21v-7"/><path d="M15.5 12.5v3.6"/><path d="M13.6 16.1h3.8"/><path d="M9 21v-5"/></>},
                    {t:'Weather & Risk', d:'Monsoon, cyclone, and voyage risk assessment', path:'/dashboard/risk-center', icon: <><path d="M2.5 8.5c1.9-2 4.1-2 6 0s4.1 2 6 0 4.1-2 6 0"/><path d="M2.5 13.2c1.9-2 4.1-2 6 0s4.1 2 6 0 4.1-2 6 0"/><path d="M2.5 17.9c1.9-2 4.1-2 6 0s4.1 2 6 0 4.1-2 6 0"/></>},
                    {t:'Market Economics', d:'Commodity pricing, bunker costs, and trade flows', path:'/dashboard/what-if', icon: <><path d="M3.5 20.5h17"/><path d="M6.5 20.5v-6"/><path d="M11 20.5V9"/><path d="M15.5 20.5v-8.5"/><path d="M20 20.5V4.6"/><path d="M4.6 8.4l4-3.2 3.4 2.6 6.6-5"/></>},
                  ].map((ds,i)=>(
                    <div key={ds.t} className="ds rv x" data-parallax={(0.05+i*0.02).toString()} style={{'--d':`${(i*0.07).toFixed(2)}s`} as any}>
                      <div className="ico"><svg className="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{ds.icon}</svg></div>
                      <div style={{flex:1}}><div className="t">{ds.t}</div><div className="d">{ds.d}</div></div>
                      <button className="go" onClick={()=>handleCapability(ds.path)}>→</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="vessels" ref={vesselsSectionRef as any} style={{height:'400vh', padding:0, position:'relative'}}>
          <div style={{position:'sticky', top:0, height:'100vh', display:'flex', alignItems:'center', overflow:'hidden', padding:'40px 24px'}}>
            <div className="wrap" style={{width:'100%'}}>
              <div className="glass soft" style={{padding:40, height:'90vh', overflow:'hidden', display:'flex', flexDirection:'column'}}>
                <div className="kicker rv in">VESSEL INTELLIGENCE • EAST COAST</div>
                <h2 className="big rv in" style={{'--d':'.06s'} as any}>Optimized for Every Cargo</h2>
                <p style={{color:'#64748b', fontSize:13, marginTop:8}}>Scroll to explore all vessel sizes → Handysize → Supramax → Panamax → Capesize → then Intelligence</p>
                <div style={{flex:1, overflow:'hidden', marginTop:20, position:'relative'}}>
                  <div ref={vesselsListRef as any} style={{display:'flex', flexDirection:'column', gap:18, willChange:'transform'}}>
                    {[
                      {name:'Handysize', cap:'20k–35k DWT • DRAFT 8–10m', color:'#0e7490', cg:'Forest products, steel, fertilizers', gauge:34, extra:'✓ All East Coast ports • 8m draft • Ideal for Haldia 10m • 20,000-35,000 MT', svg: <><path d="M4 23h44L50 29H10z"/><path d="M7 19h39"/><path d="M12.5 19v-6h7v6"/><path d="M15.5 13V9.2h3.4V13"/><path d="M26 19v-6.5l5-4"/><path d="M38 19v-6.5l5-4"/></>},
                      {name:'Supramax', cap:'50k–60k DWT • DRAFT 11–12m', color:'#0891b2', cg:'Coal, grains, regional minerals', gauge:56, extra:'✓ All East Coast • 11m draft • Kakinada 13m OK • 50,000-60,000 MT', svg: <><path d="M4 23h44L50 29H10z"/><path d="M7 19h39"/><path d="M12.5 19v-6h7v6"/><path d="M15.5 13V9.2h3.4V13"/><path d="M26 19v-6.5l5-4"/><path d="M38 19v-6.5l5-4"/><path d="M25 19h26"/></>},
                      {name:'Panamax', cap:'65k–80k DWT • DRAFT 12–14m', color:'#d97706', cg:'Large coal, iron ore, grain exports', gauge:74, extra:'✓ Paradip 17.5m OK • Vizag 16.5m OK • Most versatile • 65,000-80,000 MT', svg: <><path d="M4 23h58L64 29H10z"/><path d="M7 19h53"/><path d="M12.5 19v-6h7v6"/><path d="M15.5 13V9.2h3.4V13"/><path d="M26 19v-6.5l5-4"/><path d="M38 19v-6.5l5-4"/><path d="M50 19v-6.5l5-4"/><path d="M25 19h40"/></>},
                      {name:'Capesize', cap:'150k–180k DWT • DRAFT 17–18m', color:'#dc2626', cg:'Iron ore & coal, major bulk routes', gauge:92, extra:'✓ Dhamra 18m • Paradip 17.5m • Vizag lighterage needed • 150,000-180,000 MT', svg: <><path d="M4 23h72L78 29H10z"/><path d="M7 19h67"/><path d="M12.5 19v-6h7v6"/><path d="M15.5 13V9.2h3.4V13"/><path d="M26 19v-6.5l5-4"/><path d="M38 19v-6.5l5-4"/><path d="M50 19v-6.5l5-4"/><path d="M62 19v-6.5l5-4"/><path d="M25 19h54"/></>},
                    ].map((vc)=>(
                      <article key={vc.name} className="vc" style={{minHeight:'auto', paddingBottom:28}}>
                        <div className="em"><svg className="sv" viewBox="0 0 84 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{vc.svg}</svg></div>
                        <div className="nm">{vc.name}</div>
                        <div className="cap" style={{color:vc.color}}>{vc.cap}</div>
                        <div className="cg">{vc.cg}</div>
                        <div style={{marginTop:10, fontSize:11, background:'#f0f9ff', border:'1px solid #dbeafe', padding:'6px 10px', borderRadius:8, color:'#0e7490', lineHeight:1.4}}>{vc.extra}</div>
                        <div className="gauge" style={{marginTop:16}}><i data-gauge={vc.gauge} style={{background:`linear-gradient(90deg, ${vc.color}, #22d3ee)`, width:`${vc.gauge}%`}}></i></div>
                        <div className="gauge-lbl" style={{marginTop:8, paddingBottom:4}}><span>BERTH FIT</span><span>{vc.gauge}%</span></div>
                        <div className="wake"></div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="flow">
          <div className="wrap" style={{maxWidth:900}}>
            <div className="center">
              <div className="kicker rv">WORKFLOW • BAY OF BENGAL ROUTE</div>
              <h2 className="big rv" style={{'--d':'.06s'} as any}>From Requirements to Execution</h2>
            </div>
            <div className="pipe" id="pipe">
              <div className="pipe-line"><i ref={pipeFillRef as any} id="pipeFill"></i></div>
              {[
                {n:1, tag:'STEP 01', nm:'Cargo Requirements', d:'Define cargo type, quantity, origin, destination, and delivery timeline'},
                {n:2, tag:'STEP 02', nm:'Market Forecasting', d:'AI-powered freight rate predictions with confidence intervals'},
                {n:3, tag:'STEP 03', nm:'Vessel Optimization', d:'Optimal vessel selection based on cargo, draft, and market conditions'},
                {n:4, tag:'STEP 04', nm:'Charter Timing', d:'Intelligent BOOK/WAIT recommendations with latest safe booking dates'},
                {n:5, tag:'STEP 05', nm:'Contract Execution', d:'End-to-end contract management with cost optimization'},
              ].map(s=>(
                <div key={s.n} className="step"><div className="num">{s.n}</div><div className="tag">{s.tag}</div><div className="nm">{s.nm}</div><div className="d">{s.d}</div></div>
              ))}
            </div>
          </div>
        </section>

        <section id="ports">
          <div className="wrap">
            <EastCoastPortMap />
          </div>
        </section>

        <section id="workflow">
          <div className="wrap">
            <div className="glass soft">
              <div className="center" style={{marginBottom:40}}>
                <div className="kicker rv">PLATFORM ARCHITECTURE</div>
                <h2 className="big rv" style={{'--d':'.06s'} as any}>Intelligence Pipeline</h2>
              </div>
              <div className="wfgrid" id="wfgrid">
                {[
                  {n:'01', t:'Data Integration', d:'Unified ingestion from freight, vessel, port, and weather sources', c:'#0e7490'},
                  {n:'02', t:'Intelligence Processing', d:'Advanced data cleaning, validation, and enrichment', c:'#4a9ab5'},
                  {n:'03', t:'Feature Engineering', d:'Temporal patterns, market indicators, and operational features', c:'#2e8b57'},
                  {n:'04', t:'Freight Forecasting', d:'Multi-horizon predictions with quantile estimates', c:'#3b8dc2'},
                  {n:'05', t:'Explainability', d:'Transparent drivers behind every forecast and recommendation', c:'#7c5cbf'},
                  {n:'06', t:'Risk Assessment', d:'Comprehensive evaluation across freight, port, and weather factors', c:'#c94c4c'},
                  {n:'07', t:'Optimization', d:'Vessel and route optimization with constraint handling', c:'#0e7490'},
                  {n:'08', t:'Decision Intelligence', d:'Actionable recommendations with savings projections', c:'#5a67d8'},
                  {n:'09', t:'Insights & Reporting', d:'Automated reports and executive summaries', c:'#805ad5'},
                  {n:'10', t:'Operations Dashboard', d:'Real-time monitoring and control center', c:'#3182ce'},
                ].map(w=>(
                  <article key={w.n} className="wf"><div className="hd"><div className="n" style={{background:w.c}}>{w.n}</div><div className="t">{w.t}</div></div><div className="d">{w.d}</div><div className="scan"><i></i></div></article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="demo">
          <div className="wrap">
            <div className="glass cta">
              <h2 className="rv">Intelligence for Every Voyage</h2>
              <p className="rv" style={{'--d':'.08s'} as any}>Join leading charterers and operators optimizing their freight decisions with Saarthi. Indian East Coast default, global coverage.</p>
              <div className="row rv" style={{'--d':'.16s'} as any}>
                <button className="btn solid" onClick={handleLaunch}>Launch Platform →</button>
                <a className="btn ghost" onClick={(e)=>handleNavigation('/login', e as any)} href="/login">Sign In</a>
              </div>
            </div>
          </div>
        </section>

        <footer>
          <div className="fgrid">
            <div>
              <div className="brand">
                <div className="mark">S</div>
                <div><h1 style={{color:'#fff'}}>Saarthi</h1><p style={{color:'#7dd3fc'}}>MARITIME INTELLIGENCE</p></div>
              </div>
              <p style={{marginTop:16, fontSize:13, lineHeight:1.6}}>The trust layer for maritime. From port to port. Paradip 17.5m • Dhamra 18m • Vizag 16.5m • Indian East Coast optimized.</p>
            </div>
            <div><h4>PLATFORM</h4><div className="fcol"><a href="#platform" onClick={(e)=>{e.preventDefault(); scrollToId('platform');}}>Capabilities</a><a href="#vessels" onClick={(e)=>{e.preventDefault(); scrollToId('vessels');}}>Vessel Intelligence</a><a href="#workflow" onClick={(e)=>{e.preventDefault(); scrollToId('workflow');}}>Architecture</a><a onClick={(e)=>handleNavigation('/market', e as any)} href="/market">Live Market</a></div></div>
            <div><h4>OPERATIONS</h4><div className="fcol"><a onClick={(e)=>{e.preventDefault(); goGated('/dashboard/ports');}} href="/login">Port Intelligence</a><a onClick={(e)=>{e.preventDefault(); goGated('/dashboard/routes');}} href="/login">Route Optimization</a><a onClick={(e)=>{e.preventDefault(); goGated('/dashboard/market');}} href="/login">Market Forecast</a><a onClick={(e)=>{e.preventDefault(); goGated('/dashboard/operations');}} href="/login">Operations Hub</a></div></div>
            <div><h4>RESOURCES</h4><div className="fcol"><span>Documentation</span><span>API Reference</span><span>East Coast Guide</span><span>Support</span></div></div>
          </div>
          <div className="fbot">
            <span>©2026 Saarthi Maritime Intelligence • Built for Indian East Coast • Paradip • Dhamra • Vizag • Haldia • Kakinada</span>
            <span style={{display:'flex', gap:6, alignItems:'center'}}><i style={{width:6, height:6, borderRadius:'50%', background:'#22c55e', display:'inline-block'}}></i> OPERATIONAL • All systems normal • Bay of Bengal • 7 Ports</span>
          </div>
        </footer>
      </main>
<style dangerouslySetInnerHTML={{__html: `
        :root{
          --ink:#0f172a; --teal:#0e7490; --teal-2:#0891b2; --cyan:#06b6d4;
          --slate:#475569; --mute:#64748b; --line:rgba(15,23,42,.10);
          --glass:rgba(255,255,255,.84); --shadow:0 30px 80px rgba(4,30,51,.20);
          --sec-pad:clamp(72px,9vw,112px);
          --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
          --ease:cubic-bezier(.22,1,.36,1);
        }
        *{box-sizing:border-box}
        html{scroll-behavior:smooth;scroll-padding-top:92px}
        .nav{
          position:fixed;top:0;left:0;right:0;z-index:40;padding:14px 24px;
          display:flex;justify-content:space-between;align-items:center;gap:16px;
          background:transparent !important;
          box-shadow:none !important;
          backdrop-filter:none !important;
          border:none !important;
        }
        .brand{display:flex;align-items:center;gap:12px}
        .brand .mark{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#0e7490,#06b6d4);display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;font-size:18px;box-shadow:0 10px 26px rgba(14,116,144,.35)}
        .brand h1{font-size:16px;font-weight:800;line-height:1;margin:0;letter-spacing:-.02em}
        .brand p{margin:3px 0 0;font-size:11px;color:#0e7490;letter-spacing:.15em;font-weight:800}
        .btn{font-size:13px;padding:11px 20px;border-radius:999px;font-weight:600;text-decoration:none;border:1px solid transparent;transition:.4s var(--ease);position:relative;overflow:hidden;cursor:pointer;appearance:none;-webkit-appearance:none;font-family:inherit;line-height:1.1;display:inline-flex;align-items:center;justify-content:center;gap:8px}
        .btn.ghost{background:rgba(255,255,255,.85);border-color:rgba(15,23,42,.10);color:var(--slate);backdrop-filter:blur(8px)}
        .btn.ghost:hover{transform:translateY(-1px);box-shadow:0 12px 26px rgba(4,30,51,.14)}
        .btn.solid{background:linear-gradient(135deg,#0e7490,#0891b2);color:#fff;font-weight:700;box-shadow:0 12px 30px rgba(14,116,144,.30)}
        .btn.solid:hover{transform:translateY(-2px) scale(1.02);box-shadow:0 18px 40px rgba(14,116,144,.4)}
        .btn:focus-visible{outline:3px solid rgba(14,116,144,.45);outline-offset:2px}
        main{position:relative;z-index:2}
        section{padding:var(--sec-pad) 24px;position:relative;scroll-margin-top:96px}
        .wrap{max-width:1280px;margin:0 auto}
        .glass{background:rgba(255,255,255,.94);border:1px solid rgba(255,255,255,.75);border-radius:28px;padding:56px;box-shadow:var(--shadow)}
        .glass.soft{background:rgba(255,255,255,.88);padding:32px}
        .kicker{font-size:11px;color:var(--teal);letter-spacing:.2em;font-weight:800}
        h2.big{font-size:clamp(30px,4.4vw,46px);font-weight:800;line-height:1.02;letter-spacing:-.035em;margin:14px 0 0}
        p.lead{color:var(--slate);line-height:1.65;font-size:15.5px}
        .two{display:grid;grid-template-columns:1fr 1.15fr;gap:56px;align-items:start}
        .tick-list{margin-top:30px;background:linear-gradient(135deg,rgba(240,249,255,.96),rgba(224,242,254,.86));border:1px solid #dbeafe;border-radius:18px;padding:20px;font-size:13px;color:#0c4a6e;line-height:2}
        .ds{display:flex;gap:16px;align-items:center;padding:18px 20px;border-radius:18px;margin-bottom:12px;background:rgba(255,255,255,.95);border:1px solid rgba(15,23,42,.07);transition:transform .5s var(--ease),box-shadow .5s var(--ease),border-color .5s var(--ease)}
        .ds:hover{transform:translateX(-6px) scale(1.012);box-shadow:0 22px 46px rgba(4,30,51,.16);border-color:rgba(14,116,144,.28)}
        .ds .ico{width:46px;height:46px;border-radius:14px;background:linear-gradient(135deg,#f0f9ff,#e0f2fe);color:#0e7490;display:flex;align-items:center;justify-content:center;flex:none;transition:.5s var(--ease)}
        .ds .ico .si{width:23px;height:23px}
        .ds:hover .ico{transform:rotate(-8deg) scale(1.08);box-shadow:0 12px 24px rgba(14,116,144,.20)}
        .ds .t{font-weight:700;letter-spacing:-.01em}
        .ds .d{font-size:13px;color:var(--mute);margin-top:3px}
        .ds .go{width:38px;height:38px;border-radius:12px;background:#f8fafc;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;color:var(--teal);text-decoration:none;flex:none;transition:.5s var(--ease)}
        .ds:hover .go{background:var(--teal);color:#fff;transform:translateX(4px)}
        .vc{border-radius:22px;padding:24px;position:relative;overflow:hidden;background:linear-gradient(180deg,rgba(255,255,255,.98),rgba(248,252,255,.96));border:1px solid rgba(15,23,42,.08);transition:transform .55s var(--ease),box-shadow .55s var(--ease),border-color .55s var(--ease),opacity .55s var(--ease)}
        .vc:hover{transform:translateY(-4px) scale(1.01);box-shadow:0 32px 62px rgba(4,30,51,.20);border-color:rgba(14,116,144,.3)}
        .vc .em{height:32px;display:flex;align-items:flex-end;transition:.55s var(--ease)}
        .vc .em .sv{width:auto;height:26px;max-width:132px}
        .vc .nm{font-size:20px;font-weight:800;margin-top:12px;letter-spacing:-.02em}
        .vc .cap{font-size:11px;font-weight:800;margin-top:5px;letter-spacing:.06em}
        .vc .cg{font-size:13px;color:var(--slate);margin-top:12px;line-height:1.55}
        .gauge{margin-top:18px;height:6px;border-radius:99px;background:rgba(15,23,42,.07);overflow:hidden;position:relative}
        .gauge i{position:absolute;inset:0 auto 0 0;width:0;border-radius:99px;transition:width 1.6s var(--ease)}
        .gauge-lbl{display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.5px;color:var(--mute);margin-top:7px;letter-spacing:.06em}
        .vc .wake{position:absolute;right:-30px;bottom:-30px;width:130px;height:130px;border-radius:50%;border:1px solid rgba(14,116,144,.16);opacity:0;transition:.7s var(--ease)}
        .vc:hover .wake{opacity:1;transform:scale(1.25)}
        .pipe{position:relative;padding-left:0}
        .pipe-line{position:absolute;left:34px;top:14px;bottom:44px;width:2px;background:rgba(15,23,42,.10)}
        .pipe-line i{position:absolute;left:0;top:0;width:100%;height:0;background:linear-gradient(180deg,#06b6d4,#0e7490);box-shadow:0 0 16px rgba(6,182,212,.55)}
        .step{position:relative;margin-left:74px;margin-bottom:22px;padding:20px 22px;border-radius:16px;background:rgba(255,255,255,.95);border:1px solid rgba(15,23,42,.07);transition:transform .55s var(--ease),box-shadow .55s var(--ease),border-color .55s var(--ease),background .55s var(--ease)}
        .step:hover{transform:translateX(8px);border-color:rgba(14,116,144,.3);box-shadow:0 22px 44px rgba(4,30,51,.14)}
        .step.active{border-color:rgba(14,116,144,.42);box-shadow:0 24px 52px rgba(14,116,144,.18);background:#fff}
        .step .num{position:absolute;left:-60px;top:18px;width:30px;height:30px;border-radius:50%;background:#fff;border:2px solid rgba(15,23,42,.12);color:var(--slate);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;transition:.55s var(--ease)}
        .step.active .num{background:var(--teal);border-color:rgba(14,116,144,.4);color:#fff;box-shadow:0 0 0 6px rgba(14,116,144,.14)}
        .step .tag{font-size:10px;font-weight:800;color:var(--teal);letter-spacing:.14em}
        .step .nm{font-size:16.5px;font-weight:700;margin-top:5px;letter-spacing:-.01em}
        .step .d{font-size:13px;color:var(--slate);margin-top:6px;line-height:1.6}
        .center{text-align:center;margin-bottom:52px}
        .wfgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(268px,1fr));gap:18px}
        .wf{background:rgba(255,255,255,.96);border:1px solid rgba(15,23,42,.08);border-radius:18px;padding:22px;transition:transform .55s var(--ease),box-shadow .55s var(--ease),border-color .55s var(--ease)}
        .wf:hover{transform:translateY(-6px);box-shadow:0 26px 52px rgba(4,30,51,.16)}
        .wf.on{border-color:rgba(14,116,144,.36);box-shadow:0 22px 48px rgba(14,116,144,.16);transform:translateY(-4px)}
        .wf .hd{display:flex;gap:12px;align-items:center}
        .wf .n{width:44px;height:44px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;flex:none;font-size:14px;transition:.55s var(--ease)}
        .wf .t{font-weight:700;letter-spacing:-.01em;font-size:14.5px}
        .wf .d{font-size:13px;color:var(--slate);margin-top:12px;line-height:1.6}
        .wf .scan{height:2px;border-radius:2px;background:rgba(15,23,42,.08);margin-top:16px;overflow:hidden}
        .wf .scan i{display:block;height:100%;width:0;background:linear-gradient(90deg,#0e7490,#22d3ee);transition:width 1.4s var(--ease)}
        .cta{text-align:center}
        .cta h2{font-size:clamp(30px,4vw,44px);font-weight:800;letter-spacing:-.035em;margin:0}
        .cta p{color:var(--slate);margin:14px auto 0;max-width:620px;line-height:1.65}
        .cta .row{margin-top:30px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
        footer{position:relative;z-index:2;background:linear-gradient(180deg,rgba(9,20,36,.94),rgba(6,14,26,.98));color:#94a3b8;padding:64px 24px 46px;backdrop-filter:blur(12px)}
        .fgrid{max-width:1280px;margin:0 auto;display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:40px}
        footer h4{color:#fff;font-size:13px;font-weight:800;margin:0 0 16px;letter-spacing:.02em}
        footer a{color:#94a3b8;text-decoration:none;transition:.35s var(--ease);display:inline-block}
        footer a:hover{color:#7dd3fc;transform:translateX(3px)}
        .fcol{display:flex;flex-direction:column;gap:10px;font-size:13px}
        .fbot{max-width:1280px;margin:40px auto 0;padding-top:20px;border-top:1px solid rgba(255,255,255,.09);display:flex;justify-content:space-between;gap:12px;font-size:11px;flex-wrap:wrap}
        .rv{opacity:0;transform:translateY(22px);filter:blur(6px);transition:opacity 1.25s var(--ease) var(--d,0s),transform 1.25s var(--ease) var(--d,0s),filter 1.25s var(--ease) var(--d,0s)}
        .rv.x{transform:translateX(46px)}
        .rv.zoom{transform:scale(.94) translateY(22px)}
        .rv.in,.in .rv{opacity:1;transform:none;filter:none}
        .wipe{position:relative;display:inline-block}
        .wipe::after{content:'';position:absolute;left:0;right:0;bottom:-6px;height:2px;background:linear-gradient(90deg,#0e7490,#22d3ee);transform:scaleX(0);transform-origin:left;transition:transform 1.1s var(--ease) .25s}
        .in .wipe::after{transform:scaleX(1)}
        @media (max-width:1080px){
          .two{grid-template-columns:1fr;gap:36px}
          .fgrid{grid-template-columns:1fr 1fr}
          .glass{padding:34px}
          .pipe-line{left:16px}
          .step{margin-left:42px}
          .step .num{left:-42px}
        }
        @media (max-width:1150px){
        }
        @media (max-width:900px){
          .nav{padding:12px 14px;gap:8px}
          .brand .mark{width:34px;height:34px;border-radius:10px;font-size:16px}
          .brand h1{font-size:14px}
          .brand p{font-size:9.5px;letter-spacing:.12em}
          .btn{padding:9px 15px;font-size:12px;white-space:nowrap}
        }
        @media (max-width:560px){
          .navcta .btn.ghost{display:none}
          section{padding:80px 16px}
          .glass{padding:24px 18px;border-radius:22px}
          .rv.x{transform:translateY(22px)}
        }
      `}} suppressHydrationWarning />
      </PageTransition>
    </>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import MobileMenu from './components/MobileMenu';
// <MobileMenu />
// <div><h4>RESOURCES</h4><div className="fcol"><a href="#platform" onClick={(e)=>{e.preventDefault(); scrollToId('platform');}}>Documentation</a><a onClick={(e)=>handleNavigation('/market', e as any)} href="/market">API Reference</a><a onClick={(e)=>handleNavigation('/about', e as any)} href="/about">East Coast Guide</a><a onClick={(e)=>handleNavigation('/about', e as any)} href="/about">Support</a></div></div>
// section[id]{scroll-margin-top:96px}
// .fgrid{grid-template-columns:1fr 1fr}
