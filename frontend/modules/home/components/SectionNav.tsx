'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// ---------------------------------------------------------------------------
// SectionNav — the section buttons at the TOP-LEFT of every page, next to the
// brand: Home · Live Market · Prices · About Us.
//
// Look: a glassmorphic tile (blur + saturation + inner highlight) with two
// ambient motions on the tile itself (slow aurora drift, light sheen sweep) and
// a single shared-layout pill that SLIDES between items — the SegmentedRadio
// animation from `components/ui/radio-group-styled.tsx` (500/34 spring, with a
// reduced-motion fallback).
//
// Affordance: every item is its own raised button (white surface, hairline
// border, top highlight) that lifts on hover and presses on click, so the group
// reads as a row of buttons rather than plain text in a field. The entrance is
// a CSS keyframe, NOT a JS mount animation, so the buttons are drawn as buttons
// from the very first paint and never flash through an unstyled state.
//
// Items stay real <a href> links (prefetch + no-JS + a11y) and the current page
// is marked with aria-current.
// ---------------------------------------------------------------------------

export type SectionKey = 'home' | 'market' | 'pricing' | 'about';

const ITEMS: { key: SectionKey; label: string; path: string }[] = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'market', label: 'Live Market', path: '/market' },
  { key: 'pricing', label: 'Prices', path: '/pricing' },
  { key: 'about', label: 'About Us', path: '/about' },
];

export default function SectionNav({ current }: { current: SectionKey }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const pillId = useId();

  // Prefetch every section page once — clicks then transition instantly.
  useEffect(() => { ITEMS.forEach((it) => router.prefetch(it.path)); }, [router]);

  return (
    <nav className="secnav" aria-label="Sections">
      {ITEMS.map((it, i) => {
        const on = current === it.key;
        return (
          <a
            key={it.key}
            href={it.path}
            className={on ? 'secnav-item on' : 'secnav-item'}
            aria-current={on ? 'page' : undefined}
            style={{ animationDelay: `${(0.04 + i * 0.06).toFixed(2)}s` }}
            onMouseEnter={() => router.prefetch(it.path)}
            onFocus={() => router.prefetch(it.path)}
            onClick={(e) => { e.preventDefault(); if (!on) router.push(it.path); }}
          >
            {on && (
              <motion.span
                aria-hidden="true"
                layoutId={`secnav-pill-${pillId}`}
                className="secnav-pill"
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 34 }}
              />
            )}
            <span className="secnav-label">{it.label}</span>
          </a>
        );
      })}
      <style dangerouslySetInnerHTML={{ __html: `
        .secnav{
          position:relative;display:inline-flex;align-items:center;gap:4px;margin-left:26px;padding:5px;
          border-radius:999px;isolation:isolate;overflow:hidden;
          background:linear-gradient(135deg,rgba(255,255,255,.48),rgba(240,249,255,.28));
          border:1px solid rgba(255,255,255,.55);
          backdrop-filter:blur(20px) saturate(180%);-webkit-backdrop-filter:blur(20px) saturate(180%);
          box-shadow:0 12px 34px rgba(8,47,73,.14),inset 0 1px 0 rgba(255,255,255,.8);
        }
        /* ambient aurora drifting inside the tile */
        .secnav::before{
          content:'';position:absolute;z-index:0;inset:-60%;opacity:.42;filter:blur(22px);pointer-events:none;
          background:conic-gradient(from 0deg,rgba(14,116,144,.35),rgba(6,182,212,.22),rgba(125,211,252,.35),rgba(14,116,144,.3));
          animation:secnavDrift 22s linear infinite;
        }
        /* light sheen sweeping across the glass */
        .secnav::after{
          content:'';position:absolute;z-index:0;inset:0;border-radius:inherit;pointer-events:none;
          background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.55) 47%,transparent 64%);
          transform:translateX(-130%);animation:secnavSheen 8s cubic-bezier(.45,0,.2,1) 1.2s infinite;
        }
        @keyframes secnavDrift{to{transform:rotate(1turn)}}
        @keyframes secnavSheen{0%{transform:translateX(-130%)}55%{transform:translateX(130%)}100%{transform:translateX(130%)}}
        @keyframes secnavItemIn{from{opacity:0;translate:0 -6px}to{opacity:1;translate:0 0}}

        /* each item is a button: its own surface, border and top highlight */
        .secnav-item{
          position:relative;z-index:1;display:inline-flex;align-items:center;padding:8px 15px;border-radius:999px;
          font-family:inherit;font-size:13px;font-weight:700;letter-spacing:-.01em;line-height:1.15;
          color:#12384a;text-decoration:none;white-space:nowrap;
          background:rgba(255,255,255,.74);border:1px solid rgba(255,255,255,.85);
          box-shadow:0 2px 6px rgba(8,47,73,.10),inset 0 1px 0 rgba(255,255,255,.95);
          transition:color .3s cubic-bezier(.22,1,.36,1),background-color .3s ease,box-shadow .35s ease,border-color .3s ease,transform .35s cubic-bezier(.22,1,.36,1);
          animation:secnavItemIn .5s cubic-bezier(.22,1,.36,1) both;
        }
        .secnav-item:hover{color:#0e7490;background:rgba(255,255,255,.96);border-color:#fff;transform:translateY(-1.5px);box-shadow:0 9px 20px rgba(8,47,73,.16),inset 0 1px 0 rgba(255,255,255,.95)}
        .secnav-item:active{transform:translateY(0) scale(.98)}
        .secnav-item:focus-visible{outline:3px solid rgba(14,116,144,.45);outline-offset:2px}
        /* active page: the surface gives way to the sliding token pill */
        .secnav-item.on{color:#fff;background:transparent;border-color:transparent;box-shadow:none}
        .secnav-pill{
          position:absolute;z-index:0;inset:0;border-radius:999px;
          background:linear-gradient(135deg,#0e7490,#0891b2 52%,#06b6d4);
          box-shadow:0 10px 24px rgba(14,116,144,.42),inset 0 1px 0 rgba(255,255,255,.32);
        }
        .secnav-label{position:relative;z-index:1}

        @media (prefers-reduced-motion:reduce){
          .secnav-item{animation:none}
          .secnav::before,.secnav::after{animation:none;opacity:.2}
        }
        @media (max-width:900px){.secnav{margin-left:14px;padding:4px;gap:3px}.secnav-item{padding:7px 11px;font-size:12px}}
        @media (max-width:640px){.secnav{display:none}}
      ` }} suppressHydrationWarning />
    </nav>
  );
}
