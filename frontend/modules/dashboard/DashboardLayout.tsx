'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import PageTransition from '@/frontend/components/PageTransition';
import { CurrencyProvider } from './components/CurrencyContext';
import CurrencySwitch from './components/CurrencySwitch';
import { LoadingHazyProvider } from './components/LoadingHazyDashboard';

// DASHBOARD LAYOUT — persistent sidebar shell for all dashboard sections.

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(true);

  const navGroups = [
    {
      id: 'planning',
      label: 'Planning',
      items: [
        { href: '/dashboard', label: 'Voyage Planner', icon: '🧭', desc: 'Cargo + Feasibility' },
        { href: '/dashboard/market', label: 'Market & Forecast', icon: '📈', desc: 'Market + Risk', badge: 'NEW' },
        { href: '/dashboard/what-if', label: 'Cost & What-If', icon: '💰', desc: 'Cost + Scenarios' },
      ]
    },
    {
      id: 'decision',
      label: 'Decision',
      items: [
        { href: '/dashboard/ai-decision', label: 'AI Decision', icon: '✨', desc: 'BOOK/WAIT • Final' },
      ]
    },
    {
      id: 'operations',
      label: 'Operations',
      items: [
        { href: '/dashboard/operations', label: 'Operations Hub', icon: '⚓', desc: 'Ports • Routes' },
        // Reset: extra sidebar tabs were added outside the original design.
        // { href: '/dashboard/ports', label: 'Port Intelligence', icon: '🏗️', desc: 'East Coast ports' },
        // { href: '/dashboard/routes', label: 'Route Explorer', icon: '🗺️', desc: 'Compare routes' },
        // { href: '/dashboard/risk-center', label: 'Risk Center', icon: '🛡️', desc: 'Risk assessment' },
        // { href: '/dashboard/contracts', label: 'Contracts', icon: '📄', desc: 'COA & spot' },
        // { href: '/dashboard/alerts', label: 'Market Alerts', icon: '🔔', desc: 'Freight & weather' },
      ]
    }
  ];

  return (
    <>
      <CurrencyProvider>
      <LoadingHazyProvider>
      <PageTransition>
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f8fafc' }}>
      <motion.aside 
        animate={{ width: collapsed ? 72 : 280 }}
        transition={{ duration: 0.32, ease: [0.76,0,0.24,1] }}
        style={{ 
          background: 'white', 
          borderRight: '1px solid #e2e8f0',
          padding: collapsed ? '14px 0' : '20px 12px', 
          position: 'sticky', 
          top: 0, 
          height: '100vh', 
          display: 'flex', 
          flexDirection: 'column',
          flexShrink: 0, 
          zIndex: 20,
          overflowX: 'hidden',
          overflowY: collapsed ? 'hidden' : 'auto',
          boxShadow: '0 0 20px rgba(0,0,0,0.04)'
        }}
        className="sidebar-aside"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '2px 4px 0 4px', justifyContent: collapsed ? 'center' : 'flex-start', minHeight: 48, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', cursor: 'pointer' }} onClick={() => { router.push('/'); }} title="Back to Saarthi home">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#0e7490,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white', fontSize: 20, flexShrink: 0, boxShadow: '0 4px 14px rgba(14,116,144,0.3)' }}>S</motion.div>
            {!collapsed && (
              <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 16, letterSpacing: '-0.02em', lineHeight: 1 }}>Saarthi</div>
                <div style={{ fontSize: 11, color: '#0e7490', fontWeight: 800, letterSpacing: '0.15em' }}>MARITIME INTELLIGENCE</div>
              </motion.div>
            )}
          </div>
        </div>

        <div style={{ padding: '14px 4px 12px 4px', flexShrink: 0 }}>
          <motion.button
            whileHover={{ scale: 1.02, backgroundColor: collapsed ? '#f8fafc' : '#f1f5f9' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setCollapsed(!collapsed)}
            style={{
              width: '100%',
              height: collapsed ? 44 : 40,
              background: 'white',
              border: '1.5px solid #e2e8f0',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: 10,
              padding: collapsed ? '0' : '0 12px',
              cursor: 'pointer',
              color: '#475569',
              fontSize: 13,
              fontWeight: 600,
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.2s'
            }}
            title={collapsed ? 'Expand sidebar' : 'Collapse to icons'}
          >
            <div style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: collapsed ? '#0f172a' : '#f8fafc',
              border: `1px solid ${collapsed ? '#0f172a' : '#e2e8f0'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              color: collapsed ? 'white' : '#475569'
            }}>
              <motion.div animate={{ rotate: collapsed ? 0 : 180 }} transition={{ duration: 0.3 }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M6 3V13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  <path d="M9 6L11 8L9 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </motion.div>
            </div>
            {!collapsed && <span>{collapsed ? 'Expand' : 'Collapse to icons'}</span>}
          </motion.button>
        </div>

        <div style={{ height: 1, background: '#f1f5f9', margin: '0 4px 14px 4px', flexShrink: 0 }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: 1, padding: collapsed ? '0 8px' : '0 4px', overflow: collapsed ? 'hidden' : 'visible' }}>
          {navGroups.map(group => {
            const isItemActive = (href: string) => {
              if (href === '/dashboard') return pathname === '/dashboard';
              // Operations Hub also owns its section pages (tabs/links into it)
              if (href === '/dashboard/operations') {
                return pathname === '/dashboard/operations' ||
                  ['/dashboard/ports', '/dashboard/routes', '/dashboard/risk-center', '/dashboard/contracts', '/dashboard/alerts']
                    .some(p => pathname === p || pathname.startsWith(p + '/'));
              }
              return pathname === href || pathname.startsWith(href + '/');
            };
            const hasActive = group.items.some(item => isItemActive(item.href));
            return (
              <div key={group.id} style={{ flexShrink: 0 }}>
                {!collapsed && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', marginBottom: 6 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: hasActive ? '#0e7490' : '#94a3b8', letterSpacing: '0.07em' }}>{group.label.toUpperCase()}</span>
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {group.items.map(item => {
                    const active = isItemActive(item.href);
                    return (
                      <Link 
                        key={item.href} 
                        href={item.href} 
                        className={active ? '' : 'sidebar-nav-link'}
                        style={{ 
                          width: '100%', boxSizing: 'border-box',
                          padding: collapsed ? '12px' : '11px 12px', 
                          borderRadius: 12, 
                          background: active ? '#0e7490' : 'white', 
                          border: `1px solid ${active ? '#0e7490' : '#f1f5f9'}`, 
                          color: active ? 'white' : '#334155', 
                          textDecoration: 'none', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: 10, 
                          fontWeight: active ? 700 : 500,
                          position: 'relative',
                          justifyContent: collapsed ? 'center' : 'flex-start',
                          cursor: 'pointer',
                          boxShadow: active ? '0 3px 10px rgba(14,116,144,0.2)' : 'none',
                          transition: 'all 0.2s'
                        }}
                      >
                        <span style={{ fontSize: collapsed ? 22 : 18, flexShrink: 0, width: 26, textAlign: 'center' }}>{item.icon}</span>
                        {!collapsed && (
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.label}
                              {item.badge && <span style={{ fontSize: 8, padding: '2px 6px', borderRadius: 10, background: active ? 'white' : '#f0f9ff', color: '#0e7490', fontWeight: 700, border: `1px solid ${active ? 'white' : '#bae6fd'}` }}>{item.badge}</span>}
                            </div>
                            <div style={{ fontSize: 11, color: active ? 'rgba(255,255,255,0.75)' : '#94a3b8', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.desc}</div>
                          </div>
                        )}
                        {collapsed && (
                          <div className="sidebar-tooltip" style={{ position: 'absolute', left: '100%', top: '50%', transform: 'translateY(-50%)', marginLeft: 14, background: '#0f172a', color: 'white', padding: '9px 12px', borderRadius: 10, fontSize: 12, whiteSpace: 'nowrap', pointerEvents: 'none', opacity: 0, transition: 'opacity 0.2s', zIndex: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.18)', fontWeight: 600 }}>
                            {item.label}
                            <div style={{ fontSize: 10, opacity: 0.7, fontWeight: 400, marginTop: 2 }}>{item.desc}</div>
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid #f1f5f9', padding: collapsed ? '14px 8px 10px 8px' : '14px 4px 10px 4px', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', gap: 8 }}>
            <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {collapsed ? 'v2.4' : 'Saarthi Platform • v2.4'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px rgba(34,197,94,0.5)' }} />
              {!collapsed && <span style={{ fontSize: 10, color: '#15803d', fontWeight: 700, whiteSpace: 'nowrap' }}>All systems live</span>}
            </div>
          </div>
        </div>
      </motion.aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Topbar row: $/₹ currency switch sits above the page title, never on top of it */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', padding: '12px 24px 0', minHeight: 44, boxSizing: 'border-box', flexShrink: 0 }}>
          <CurrencySwitch compact />
        </div>
        <main style={{ flex: 1, minWidth: 0 }}>{children}</main>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .sidebar-aside { scrollbar-width: none; -ms-overflow-style: none; user-select: none; -webkit-user-select: none; }
        .sidebar-aside::-webkit-scrollbar { display: none; }
        .sidebar-aside a, .sidebar-aside button, .sidebar-aside [data-clickable] { cursor: pointer; }
        .sidebar-tooltip { opacity: 0; pointer-events: none; }
        a:hover .sidebar-tooltip { opacity: 1 !important; }
        .sidebar-nav-link:hover { background: #f0f9ff !important; border-color: #bae6fd !important; }
      `}} />
    </div>
      </PageTransition>

      </LoadingHazyProvider>
      </CurrencyProvider>
    </>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// {/* Dedicated topbar row so the currency switch never overlaps page titles */}
// <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', padding: '12px 24px 0', minHeight: 44 }}>
//   <CurrencySwitch compact />
// </div>
// @media (max-width: 768px) {
//   .sidebar-aside { width: 60px !important; min-width: 60px; }
// }
