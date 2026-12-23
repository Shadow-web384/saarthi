'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';
import { normalizeContractRow } from '@/frontend/lib/apiShapes';


// Parse legacy values like "$1.78M" / "$500k" into plain USD numbers
const parseMoneyUsd = (v: any): number => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const str = String(v || '');
  const n = parseFloat(str.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(n) || n === 0) return 0;
  return Math.round(n * (str.toLowerCase().includes('k') ? 1000 : 1000000));
};

export default function ContractsPage() {
  const { fmt } = useCurrency();
  const [filter, setFilter] = useState('all');
  const [contracts, setContracts] = useState<any[]>([]);
  const [showNewModal, setShowNewModal] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [newContract, setNewContract] = useState({ route: 'Hay Point → Paradip', vessel: 'Panamax 80k DWT', cargo: '75k MT Coking Coal', value: '$1.8M', type: 'COA' });

  useEffect(() => {
    const saved = localStorage.getItem('freightiq_contracts');
    if (saved) {
      // migrate legacy rows that store `value: '$1.78M'` instead of `usd`
      setContracts(JSON.parse(saved).map((c: any) => {
        const row = normalizeContractRow(c);
        return row.usd != null ? row : { ...row, usd: parseMoneyUsd(row.value) };
      }));
    } else {
      const initial = [
        { id: 'COA-2026-001', route: 'Hay Point → Paradip', vessel: 'Panamax 80k DWT', cargo: '75k MT Coking Coal', usd: 1780000, status: 'Ongoing', progress: 65, start: '2026-10-15', end: '2026-11-15', type: 'COA', saving: '11.8%' },
        { id: 'SPOT-2026-042', route: 'Richards Bay → Vizag', vessel: 'Supramax 58k DWT', cargo: '55k MT Thermal Coal', usd: 1450000, status: 'Completed', progress: 100, start: '2026-09-01', end: '2026-09-18', type: 'Spot', saving: '0%' },
        { id: 'COA-2026-002', route: 'Hay Point → Dhamra', vessel: 'Capesize 170k DWT', cargo: '150k MT Iron Ore', usd: 3200000, status: 'Ongoing', progress: 30, start: '2026-11-01', end: '2026-12-10', type: 'COA', saving: '14.2%' },
        { id: 'TC-2026-011', route: 'Vancouver → Kakinada', vessel: 'Handysize 32k DWT', cargo: '30k MT Grain', usd: 890000, status: 'Completed', progress: 100, start: '2026-08-10', end: '2026-08-28', type: 'Time Charter', saving: '6.5%' },
      ];
      setContracts(initial);
      localStorage.setItem('freightiq_contracts', JSON.stringify(initial));
    }
  }, []);

  const saveContracts = (updated: any[]) => {
    setContracts(updated);
    localStorage.setItem('freightiq_contracts', JSON.stringify(updated));
  };

  const createContract = () => {
    const newId = `COA-2026-${String(contracts.length + 1).padStart(3, '0')}`;
    const usdNum = parseMoneyUsd(newContract.value);
    const contract = {
      id: newId,
      route: newContract.route,
      vessel: newContract.vessel,
      cargo: newContract.cargo,
      usd: usdNum,
      status: 'Ongoing',
      progress: 0,
      start: new Date().toISOString().split('T')[0],
      end: '2026-12-31',
      type: newContract.type,
      saving: '12.0%'
    };
    saveContracts([contract, ...contracts]);
    setShowNewModal(false);
    setNewContract({ route: 'Hay Point → Paradip', vessel: 'Panamax 80k DWT', cargo: '75k MT Coking Coal', value: '$1.8M', type: 'COA' });
  };

  const updateProgress = (id: string, progress: number) => {
    const updated = contracts.map(c => c.id === id ? { ...c, progress, status: progress === 100 ? 'Completed' : progress > 0 ? 'Ongoing' : 'Pending' } : c);
    saveContracts(updated);
  };

  const filtered = filter === 'all' ? contracts : contracts.filter(c => c.status.toLowerCase() === filter);
  const totalValue = contracts.filter(c => c.status === 'Ongoing').reduce((sum, c) => sum + (c.usd || 0) / 1000000, 0);
  const totalSavings = contracts.length ? contracts.reduce((sum, c) => sum + (parseFloat(String(c.saving ?? '').replace('%','')) || 0), 0) / contracts.length : 0;

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Contracts</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{contracts.filter(c => c.status === 'Ongoing').length} ongoing • {contracts.filter(c => c.status === 'Completed').length} completed • Total value {fmt(totalValue * 1000000, { compact: true })}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {['all','ongoing','completed'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{ padding: '8px 14px', borderRadius: 20, background: filter===f?'#0e7490':'white', color: filter===f?'white':'#475569', border: `1px solid ${filter===f?'#0e7490':'#e2e8f0'}`, fontSize: 12, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize' }}>{f}</button>
            ))}
          </div>
          <button onClick={() => setShowNewModal(true)} style={{ background: '#0e7490', color: 'white', border: 'none', borderRadius: 20, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>+ New Contract</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 11, color: '#64748b' }}>TOTAL CONTRACTS</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{contracts.length}</div>
          <div style={{ fontSize: 11, color: '#475569' }}>{contracts.filter(c => c.status === 'Ongoing').length} ongoing</div>
        </div>
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 11, color: '#64748b' }}>ACTIVE VALUE</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{fmt(totalValue * 1000000, { compact: true })}</div>
          <div style={{ fontSize: 11, color: '#475569' }}>Ongoing contracts</div>
        </div>
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 11, color: '#0c4a6e' }}>AVG SAVINGS</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0e7490', marginTop: 4 }}>{totalSavings.toFixed(1)}%</div>
          <div style={{ fontSize: 11, color: '#0e7490' }}>vs spot market</div>
        </div>
      </div>

      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.6fr 0.5fr 0.4fr', gap: 16, padding: '12px 20px', background: '#f8fafc', fontSize: 11, color: '#64748b', fontWeight: 600 }}>
          <div>CONTRACT / ROUTE</div><div>VESSEL / CARGO</div><div>STATUS</div><div>PROGRESS</div><div>ACTION</div>
        </div>
        {filtered.map((c,i) => (
          <motion.div key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i*0.03 }} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.6fr 0.5fr 0.4fr', gap: 16, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#0e7490', cursor: 'pointer' }} onClick={() => setSelected(c)}>{c.id}</div>
              <div style={{ fontSize: 12, color: '#475569' }}>{c.route}</div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>{c.start} → {c.end}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: '#334155' }}>{c.vessel}</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>{c.cargo} • {fmt(c.usd, { compact: true })} • {c.type}</div>
            </div>
            <div><span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, background: c.status==='Ongoing'?'#f0f9ff':c.status==='Completed'?'#f0fdf4':'#fffbeb', color: c.status==='Ongoing'?'#0e7490':c.status==='Completed'?'#15803d':'#d97706', border: '1px solid #e2e8f0' }}>{c.status}</span></div>
            <div>
              <div style={{ width: '100%', height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${c.progress}%`, height: '100%', background: c.status==='Completed'?'#22c55e':'#0e7490', borderRadius: 3, transition: 'width 0.5s' }} />
              </div>
              <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                <button onClick={() => updateProgress(c.id, Math.max(0, c.progress - 10))} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 6, border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer' }}>-</button>
                <span style={{ fontSize: 10, color: '#64748b' }}>{c.progress}%</span>
                <button onClick={() => updateProgress(c.id, Math.min(100, c.progress + 10))} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 6, border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer' }}>+</button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button onClick={() => setSelected(c)} style={{ fontSize: 11, background: 'white', border: '1px solid #e2e8f0', padding: '4px 8px', borderRadius: 6, cursor: 'pointer' }}>View</button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {showNewModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 400, width: '100%', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>New Contract</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600 }}>Route</label>
                  <input value={newContract.route} onChange={e => setNewContract({...newContract, route: e.target.value})} style={{ width: '100%', marginTop: 4, border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px', fontSize: 13 }} />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600 }}>Vessel</label>
                  <select value={newContract.vessel} onChange={e => setNewContract({...newContract, vessel: e.target.value})} style={{ width: '100%', marginTop: 4, border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px', fontSize: 13 }}>
                    <option>Handysize 32k DWT</option>
                    <option>Supramax 58k DWT</option>
                    <option>Panamax 80k DWT</option>
                    <option>Capesize 170k DWT</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600 }}>Cargo</label>
                  <input value={newContract.cargo} onChange={e => setNewContract({...newContract, cargo: e.target.value})} style={{ width: '100%', marginTop: 4, border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px', fontSize: 13 }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600 }}>Value</label>
                    <input value={newContract.value} onChange={e => setNewContract({...newContract, value: e.target.value})} style={{ width: '100%', marginTop: 4, border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px', fontSize: 13 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600 }}>Type</label>
                    <select value={newContract.type} onChange={e => setNewContract({...newContract, type: e.target.value})} style={{ width: '100%', marginTop: 4, border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px', fontSize: 13 }}>
                      <option>COA</option>
                      <option>Spot</option>
                      <option>Time Charter</option>
                    </select>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                <button onClick={() => setShowNewModal(false)} style={{ flex: 1, background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px', cursor: 'pointer' }}>Cancel</button>
                <button onClick={createContract} style={{ flex: 1, background: '#0e7490', color: 'white', border: 'none', borderRadius: 10, padding: '10px', fontWeight: 600, cursor: 'pointer' }}>Create Contract</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setSelected(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 500, width: '100%', border: '1px solid #e2e8f0' }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>{selected.id}</h3>
                <button onClick={() => setSelected(null)} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' }}>✕</button>
              </div>
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Route</span><span style={{ fontWeight: 600 }}>{selected.route}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Vessel</span><span>{selected.vessel}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Cargo</span><span>{selected.cargo}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Value</span><span style={{ fontWeight: 700 }}>{fmt(selected.usd, { compact: true })}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Type</span><span>{selected.type} • Saves {selected.saving}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Period</span><span>{selected.start} → {selected.end}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Progress</span><span>{selected.progress}% • {selected.status}</span></div>
              </div>
              <div style={{ marginTop: 20, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, padding: 12, fontSize: 11, color: '#0c4a6e' }}>
                Contract management is now fully functional with create, view, progress tracking, and local persistence.
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// const totalSavings = contracts.length ? contracts.reduce((sum, c) => sum + (parseFloat(c.saving.replace('%','')) || 0), 0) / contracts.length : 0;
// <div className="ctr-page" style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
//   <style dangerouslySetInnerHTML={{__html: `
//     @media (max-width: 900px) {
//       .ctr-page { padding: 16px !important; }
//       .ctr-page [style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
//       .ctr-page [style*="overflow: 'hidden'"] { overflow-x: auto !important; }
//     }
//   `}} suppressHydrationWarning />
// <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflowX: 'auto' }}>
