'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useCurrency } from './CurrencyContext';
import { EAST_COAST_PORTS, HAY_POINT } from '@/shared/constants/maritime';

// One shared East Coast port list for every screen (8 ports).
export { EAST_COAST_PORTS, HAY_POINT };

// Free sea routes - no API, just coordinates
const DIRECT_ROUTE_SVG = "M 400 230 Q 320 170 250 130 Q 220 110 200 90";
const VIA_VIZAG_ROUTE_SVG = "M 400 230 Q 340 190 260 150 Q 210 125 185 165 Q 190 125 200 90";

export default function RouteMap({ origin, destination, ports }: { origin?: any, destination?: any, ports?: any[] }) {
  const { fmt } = useCurrency();
  const [showNautical, setShowNautical] = useState(true);
  const [showRoute2, setShowRoute2] = useState(true);
  const [is3D, setIs3D] = useState(false);
  const [selectedPort, setSelectedPort] = useState<any>(EAST_COAST_PORTS[0]);
  const [shipPos, setShipPos] = useState(0);

  // Vessel animation
  useEffect(() => {
    const interval = setInterval(() => {
      setShipPos(prev => (prev + 0.3) % 100);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Enhanced Free SVG Map - 100% free, works offline, no API key, no internet needed
  const EnhancedMap = () => (
    <div style={{ height: 520, background: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 20%, #bae6fd 50%, #7dd3fc 100%)', border: '1px solid #bae6fd', borderRadius: 16, position: 'relative', overflow: 'hidden' }}>
      {/* Top Controls */}
      <div style={{ position: 'absolute', top: 12, left: 12, right: 12, display: 'flex', justifyContent: 'space-between', zIndex: 5, gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ background: 'rgba(255,255,255,0.96)', backdropFilter: 'blur(16px)', padding: '7px 12px', borderRadius: 999, fontSize: 10, fontWeight: 700, border: '1px solid #e2e8f0', color: '#0e7490', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
            Bay of Bengal • {EAST_COAST_PORTS.length} Ports • Live Routing
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button onClick={() => setShowNautical(!showNautical)} style={{ background: showNautical ? '#0e7490' : 'white', color: showNautical ? 'white' : '#475569', border: `1px solid ${showNautical ? '#0e7490' : '#e2e8f0'}`, padding: '5px 10px', borderRadius: 999, fontSize: 10, fontWeight: 600, cursor: 'pointer' }}>
              ⚓ Nautical {showNautical ? 'ON' : 'OFF'}
            </button>
            <button onClick={() => setShowRoute2(!showRoute2)} style={{ background: showRoute2 ? '#fffbeb' : 'white', color: showRoute2 ? '#92400e' : '#475569', border: `1px solid ${showRoute2 ? '#f59e0b' : '#e2e8f0'}`, padding: '5px 10px', borderRadius: 999, fontSize: 10, fontWeight: 600, cursor: 'pointer' }}>
              {showRoute2 ? '●' : '○'} Via Vizag
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <div style={{ background: '#0f172a', color: 'white', padding: '5px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600 }}>
            🚢 Panamax 80k • {shipPos.toFixed(0)}% • 13d
          </div>
          <div style={{ background: 'white', border: '1px solid #e2e8f0', padding: '4px 8px', borderRadius: 999, fontSize: 9, fontWeight: 600, color: '#475569' }}>
            {`5000NM • ${fmt(26.5, { decimals: 1 })}/t`}
          </div>
        </div>
      </div>

      <svg viewBox="0 0 520 360" style={{ width: '100%', height: '100%' }}>
        <defs>
          <linearGradient id="seaGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#bae6fd" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.7" />
          </linearGradient>
          <pattern id="waves2" x="0" y="0" width="80" height="16" patternUnits="userSpaceOnUse">
            <path d="M0,8 Q20,0 40,8 T80,8" fill="none" stroke="#0e7490" strokeWidth="0.6" opacity="0.15" />
          </pattern>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <rect width="520" height="360" fill="url(#seaGrad2)" rx="16" />
        <rect width="520" height="360" fill="url(#waves2)" rx="16" opacity="0.6" />

        {/* Indian East Coast - detailed coastline */}
        <path d="M 180 20 Q 185 45 188 75 Q 190 105 192 135 Q 195 165 198 195 Q 200 225 205 255 Q 208 280 212 310 Q 215 330 220 350" stroke="#0e7490" strokeWidth="4" fill="none" opacity="0.25" strokeLinecap="round" />
        <path d="M 175 20 Q 182 50 185 80 Q 188 110 190 140 Q 192 170 195 200 Q 198 230 202 260" stroke="#06b6d4" strokeWidth="1.8" fill="none" opacity="0.25" strokeDasharray="5 5" />
        
        {/* Depth contours - free, no API */}
        {showNautical && (
          <>
            <path d="M 140 40 Q 160 80 165 120 Q 170 160 175 200 Q 180 240 190 280" stroke="#0e7490" strokeWidth="1" fill="none" opacity="0.15" strokeDasharray="3 3" />
            <text x="135" y="45" fontSize="6" fill="#0e7490" opacity="0.5">10m</text>
            <path d="M 120 30 Q 140 70 145 110 Q 150 150 155 190 Q 160 230 170 270" stroke="#0891b2" strokeWidth="1" fill="none" opacity="0.12" strokeDasharray="3 3" />
            <text x="115" y="35" fontSize="6" fill="#0891b2" opacity="0.4">20m</text>
          </>
        )}

        {/* Australia - Hay Point */}
        <g>
          <ellipse cx="400" cy="230" rx="55" ry="32" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" opacity="0.95" />
          <text x="400" y="232" fontSize="11" fill="#92400e" fontWeight="800" textAnchor="middle">Hay Point</text>
          <text x="400" y="242" fontSize="7.5" fill="#92400e" textAnchor="middle">19m • 5 berths • Coal Hub</text>
          <circle cx="400" cy="230" r="3.5" fill="#f59e0b" stroke="white" strokeWidth="1.5" />
        </g>

        {/* Direct route */}
        <motion.path
          d={DIRECT_ROUTE_SVG}
          stroke="#0e7490"
          strokeWidth="3.2"
          fill="none"
          strokeDasharray="10 6"
          opacity="0.95"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.5, ease: "easeInOut" }}
          filter="url(#glow)"
        />
        
        {/* Via Vizag route */}
        {showRoute2 && (
          <motion.path
            d={VIA_VIZAG_ROUTE_SVG}
            stroke="#d97706"
            strokeWidth="2.2"
            fill="none"
            strokeDasharray="6 4"
            opacity="0.75"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2.5, delay: 0.3, ease: "easeInOut" }}
          />
        )}

        {/* Animated ship */}
        <g transform={`translate(${400 - (shipPos * 2)}, ${230 - (shipPos * 1.4)})`}>
          <motion.g animate={{ y: [0, -2.5, 0], rotate: [-1, 1, -1] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}>
            <text fontSize="22" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }}>🚢</text>
            <motion.path d="M -14 9 Q -20 13 -26 10" stroke="#0e7490" strokeWidth="1.2" fill="none" opacity="0.5" animate={{ d: ["M -14 9 Q -20 13 -26 10", "M -14 9 Q -22 15 -30 10", "M -14 9 Q -20 13 -26 10"] }} transition={{ duration: 1.2, repeat: Infinity }} />
          </motion.g>
        </g>

        {/* Ports - Interactive */}
        {EAST_COAST_PORTS.map((port) => (
          <g key={port.name} onClick={() => setSelectedPort(port)} style={{ cursor: 'pointer' }}>
            <motion.circle
              cx={port.x}
              cy={port.y}
              r={port.status === 'Good' ? 11 : port.status === 'Medium' ? 8 : 6}
              fill={port.status === 'Good' ? '#0e7490' : port.status === 'Medium' ? '#d97706' : '#dc2626'}
              stroke="white"
              strokeWidth="2.5"
              whileHover={{ scale: 1.25 }}
              whileTap={{ scale: 0.95 }}
              style={{ filter: 'drop-shadow(0 2px 6px rgba(14,116,144,0.3))' }}
            />
            {port.status === 'Good' && (
              <circle cx={port.x} cy={port.y} r="18" fill="#0e7490" opacity="0.12" />
            )}
            <text x={port.x} y={port.y - 18} fontSize="10.5" fill="#0f172a" fontWeight="800" textAnchor="middle">{port.name}</text>
            <text x={port.x} y={port.y - 28} fontSize="7" fill="#475569" textAnchor="middle">{port.draft}m • {port.state}</text>
            {selectedPort.name === port.name && (
              <g>
                <rect x={port.x - 38} y={port.y + 14} width="76" height="16" fill="white" rx="8" stroke="#e2e8f0" strokeWidth="1" />
                <text x={port.x} y={port.y + 24} fontSize="7" fill="#0e7490" fontWeight="700" textAnchor="middle">● {port.berths} berths • {port.status}</text>
              </g>
            )}
          </g>
        ))}

        {/* Nautical symbols - free */}
        {showNautical && (
          <>
            <g transform="translate(200, 70)">
              <text fontSize="8">💡</text>
              <text x="10" y="3" fontSize="6" fill="#0e7490">Paradip Light</text>
            </g>
            <g transform="translate(185, 145)">
              <text fontSize="7">🟢</text>
              <text x="10" y="3" fontSize="5" fill="#0e7490">Vizag Buoy</text>
            </g>
          </>
        )}

        {/* Distance legend */}
        <g transform="translate(12, 325)">
          <rect x="0" y="0" width="300" height="22" fill="rgba(255,255,255,0.96)" rx="11" stroke="#e2e8f0" strokeWidth="1" />
          <line x1="8" y1="11" x2="24" y2="11" stroke="#0e7490" strokeWidth="3" strokeDasharray="5 3" />
          <text x="28" y="14" fontSize="8" fill="#0f172a" fontWeight="700">Direct 13d 5000NM {fmt(26.5, { decimals: 1 })}/t</text>
          {showRoute2 && (
            <>
              <line x1="115" y1="11" x2="131" y2="11" stroke="#d97706" strokeWidth="2.2" strokeDasharray="4 3" />
              <text x="135" y="14" fontSize="8" fill="#0f172a" fontWeight="600">Via Vizag 12.5d {fmt(28, { decimals: 0 })}/t</text>
            </>
          )}
          <text x="210" y="14" fontSize="7" fill="#0e7490" fontWeight="600">⚓ Panamax 80k</text>
        </g>

        {/* Compass */}
        <g transform="translate(485, 35)">
          <circle cx="0" cy="0" r="18" fill="white" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.95" />
          <text x="0" y="2" fontSize="12" textAnchor="middle">🧭</text>
          <text x="0" y="-13" fontSize="6" fill="#64748b" textAnchor="middle" fontWeight="700">N</text>
        </g>

        {/* Scale */}
        <g transform="translate(380, 325)">
          <rect x="0" y="0" width="80" height="18" fill="white" rx="6" stroke="#e2e8f0" opacity="0.9" />
          <line x1="6" y1="9" x2="30" y2="9" stroke="#0f172a" strokeWidth="1.5" />
          <line x1="6" y1="6" x2="6" y2="12" stroke="#0f172a" strokeWidth="1" />
          <line x1="30" y1="6" x2="30" y2="12" stroke="#0f172a" strokeWidth="1" />
          <text x="34" y="12" fontSize="7" fill="#0f172a" fontWeight="600">200 NM</text>
        </g>
      </svg>

      {/* Bottom details */}
      <div style={{ position: 'absolute', bottom: 10, left: 12, right: 12, display: 'flex', justifyContent: 'space-between', gap: 8, zIndex: 3 }}>
        <div style={{ background: 'rgba(255,255,255,0.96)', backdropFilter: 'blur(12px)', padding: '8px 12px', borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', maxWidth: 320 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#0f172a' }}>📍 {selectedPort.name} • {selectedPort.draft}m • {selectedPort.state} • {selectedPort.loa}m LOA</div>
          <div style={{ fontSize: 8, color: '#475569', marginTop: 2 }}>{selectedPort.max_dwt/1000}k DWT • {selectedPort.berths} berths • {selectedPort.waiting_hours}h wait • {selectedPort.congestion_days}d congestion • {selectedPort.cargo.join(', ')}</div>
          <div style={{ fontSize: 8, color: selectedPort.status==='Good'?'#15803d':selectedPort.status==='Medium'?'#d97706':'#dc2626', fontWeight: 700, marginTop: 2 }}>
            {selectedPort.status==='Good'?'●':selectedPort.status==='Medium'?'◐':'○'} {selectedPort.status} • {selectedPort.remark}
          </div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.96)', padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 8, color: '#64748b', maxWidth: 180, lineHeight: 1.3 }}>
          <b style={{ color: '#0f172a' }}>LIVE ROUTE MAP</b><br/>
          Hay Point [-21.28,149.30] → Paradip [20.26,86.65]<br/>
          Malacca Strait • 7 ports • Draft circles
        </div>
      </div>
    </div>
  );

  return <EnhancedMap />;
}
