'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';

import GeopoliticalRisk, { MaritimeAlerts } from '@/frontend/modules/dashboard/components/GeopoliticalRisk';

export default function AlertsPage() {
  const { fmt } = useCurrency();
  const router = useRouter();
  const [alerts, setAlerts] = useState([
    { id: 1, severity: 'High', title: 'Freight Rate Increase +12% on Australia → Paradip', desc: 'Baltic Dry Index increased due to port congestion at Hay Point.', rate: [26.4, 29.6], time: '2 hours ago', route: 'Hay Point → Paradip', action: 'WAIT', read: false },
    { id: 2, severity: 'Medium', title: 'Vessel Delay at Visakhapatnam', desc: 'Panamax availability reduced, waiting time increased to 3.2 days. Consider alternate port Dhamra.', time: '5 hours ago', route: 'Vizag', action: 'Alternate Port', read: false },
    { id: 3, severity: 'High', title: 'Weather Advisory: Bay of Bengal', desc: 'Low pressure system near Paradip, wind 45km/h, wave height 2.8m. Expected delay +2 days.', time: '8 hours ago', route: 'East Coast', action: 'Add Buffer', read: true },
    { id: 4, severity: 'Low', title: 'Port Availability Improved at Dhamra', desc: 'Congestion reduced to 0.8 days, 4 berths available. Draft 18m supports Capesize vessels.', time: '1 day ago', route: 'Dhamra', action: 'BOOK', read: true },
  ]);
  const [filter, setFilter] = useState('all');
  const filtered = filter === 'all' ? alerts : alerts.filter(a => a.severity.toLowerCase() === filter);

  const handleAction = (alert: any) => {
    // Make action buttons functional
    if (alert.action === 'WAIT' || alert.title.includes('Freight Rate')) {
      // Save scenario to localStorage and go to what-if with that scenario
      localStorage.setItem('freightiq_alert_scenario', JSON.stringify({ freight: 12, route: alert.route }));
      router.push('/dashboard/what-if');
    } else if (alert.action === 'Alternate Port' || alert.route.includes('Vizag')) {
      localStorage.setItem('freightiq_alert_route', JSON.stringify({ destination: 'Dhamra, India' }));
      router.push('/dashboard/routes');
    } else if (alert.action === 'Add Buffer' || alert.title.includes('Weather')) {
      localStorage.setItem('freightiq_alert_risk', JSON.stringify({ weather: true }));
      router.push('/dashboard/risk-center');
    } else if (alert.action === 'BOOK') {
      localStorage.setItem('freightiq_alert_booking', JSON.stringify({ port: alert.route, action: 'BOOK' }));
      router.push('/dashboard');
    } else {
      router.push('/dashboard');
    }
    // Mark as read
    setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, read: true } : a));
  };

  const markAllRead = () => setAlerts(prev => prev.map(a => ({ ...a, read: true })));
  const dismissAlert = (id: number) => setAlerts(prev => prev.filter(a => a.id !== id));

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Market Alerts</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{alerts.filter(a => !a.read).length} unread • Real-time freight, vessel, and weather notifications</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={markAllRead} style={{ fontSize: 11, background: 'white', border: '1px solid #e2e8f0', padding: '6px 12px', borderRadius: 20, cursor: 'pointer' }}>Mark all read</button>
          <div style={{ display: 'flex', gap: 6 }}>
            {['all','High','Medium','Low'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{ padding: '6px 12px', borderRadius: 20, background: filter===f?'#0e7490':'white', color: filter===f?'white':'#475569', border: `1px solid ${filter===f?'#0e7490':'#e2e8f0'}`, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>{f}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.map((alert, i) => (
          <motion.div key={alert.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i*0.05 }} style={{ background: alert.read ? '#f8fafc' : 'white', border: `1px solid ${alert.severity==='High'?'#fecaca':alert.severity==='Medium'?'#fde68a':'#e2e8f0'}`, borderRadius: 12, padding: 16, display: 'flex', gap: 12, opacity: alert.read ? 0.8 : 1 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: alert.severity==='High'?'#fef2f2':alert.severity==='Medium'?'#fffbeb':'#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{alert.severity==='High'?'⚠️':alert.severity==='Medium'?'⏱️':'✅'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: alert.read ? '#475569' : '#0f172a' }}>{alert.title}</div>
                <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: alert.severity==='High'?'#fef2f2':alert.severity==='Medium'?'#fffbeb':'#f0fdf4', color: alert.severity==='High'?'#dc2626':alert.severity==='Medium'?'#d97706':'#15803d', border: '1px solid #e2e8f0' }}>{alert.severity}</span>
                {!alert.read && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#0e7490', display: 'inline-block' }} />}
              </div>
              <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{alert.desc}{alert.rate ? ` Current rate ${fmt(alert.rate[0], { decimals: 1 })}/ton → ${fmt(alert.rate[1], { decimals: 1 })}/ton.` : ''}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>{alert.time} • {alert.route}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={() => dismissAlert(alert.id)} style={{ fontSize: 11, background: 'white', border: '1px solid #e2e8f0', padding: '4px 10px', borderRadius: 20, cursor: 'pointer', color: '#64748b' }}>Dismiss</button>
                  <button onClick={() => handleAction(alert)} style={{ fontSize: 11, background: alert.action==='WAIT'?'#fffbeb':alert.action==='BOOK'?'#f0fdf4':'#f0f9ff', color: alert.action==='WAIT'?'#d97706':alert.action==='BOOK'?'#15803d':'#0e7490', border: `1px solid ${alert.action==='WAIT'?'#fde68a':alert.action==='BOOK'?'#bbf7d0':'#bae6fd'}`, padding: '4px 12px', borderRadius: 20, fontWeight: 600, cursor: 'pointer' }}>{alert.action} →</button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        {filtered.length === 0 && (
          <div style={{ background: 'white', border: '1px dashed #e2e8f0', borderRadius: 12, padding: 32, textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 24 }}>✅</div>
            <div style={{ fontSize: 13, marginTop: 8 }}>No alerts in this category</div>
          </div>
        )}
      </div>

      {/* Maritime alerts (NAVAREA-style) + geopolitical intelligence */}
      <div style={{ marginTop: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: '#334155', marginBottom: 8, letterSpacing: '0.04em' }}>🚨 MARITIME ALERTS</div>
        <MaritimeAlerts />
      </div>
      <div style={{ marginTop: 20 }}>
        <GeopoliticalRisk compact />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// const filtered = filter === 'all' ? alerts : alerts.filter(a => a.severity.toLowerCase() === filter.toLowerCase());
