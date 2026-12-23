'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Live Market', path: '/market' },
  { label: 'Prices', path: '/pricing' },
  { label: 'About Us', path: '/about' },
];

/** Mobile menu drawer for Home/Market/Pricing/About (visible <= 640px). */
export default function MobileMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <div className="mnav">
      <button
        type="button"
        className="mnav-btn"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? '✕' : '☰'}
      </button>
      {open && (
        <div className="mnav-drawer" role="menu">
          {LINKS.map((l) => (
            <button
              key={l.path}
              type="button"
              role="menuitem"
              className="mnav-item"
              onClick={() => { setOpen(false); router.push(l.path); }}
            >
              {l.label}
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            className="mnav-item mnav-signin"
            onClick={() => { setOpen(false); router.push('/login'); }}
          >
            Sign In
          </button>
        </div>
      )}
      <style dangerouslySetInnerHTML={{ __html: `
        .mnav{display:none;position:relative;z-index:80}
        .mnav-btn{width:40px;height:40px;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:rgba(255,255,255,.85);font-size:18px;font-weight:700;color:#0f172a;cursor:pointer;display:flex;align-items:center;justify-content:center}
        .mnav-drawer{position:absolute;right:0;top:48px;width:min(240px,80vw);background:#fff;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 18px 40px rgba(4,30,51,.18);padding:8px;display:flex;flex-direction:column;gap:4px}
        .mnav-item{text-align:left;padding:11px 12px;border-radius:10px;border:none;background:white;font-size:14px;font-weight:600;color:#0f172a;cursor:pointer}
        .mnav-item:hover{background:#f0f9ff;color:#0e7490}
        .mnav-signin{background:#0e7490;color:#fff;text-align:center;margin-top:4px}
        .mnav-signin:hover{background:#0891b2;color:#fff}
        @media (max-width:640px){.mnav{display:block}.nav .navcta{display:none !important}}
      ` }} suppressHydrationWarning />
    </div>
  );
}
