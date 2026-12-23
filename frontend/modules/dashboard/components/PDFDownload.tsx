'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLoadingHazy } from './LoadingHazyDashboard';
import { useCurrency } from './CurrencyContext';

export function generateSaarthiPDF(data: any, fmt?: (usd: number, o?: any) => string) {
  const f = fmt || ((usd: number, o?: any) => '$' + (o?.decimals != null ? usd.toFixed(o.decimals) : usd.toLocaleString()));
  const reportContent = `
SAARTHI - MARITIME INTELLIGENCE REPORT
==========================================
Generated: ${new Date().toLocaleString()}
Report ID: FIQ-${Date.now().toString().slice(-6)}

VOYAGE DETAILS
--------------
Origin: ${data.voyage?.origin || 'Hay Point, Australia'}
Destination: ${data.voyage?.destination || 'Paradip, India'}
Cargo: ${data.voyage?.quantity?.toLocaleString() || '75,000'} MT ${data.voyage?.cargoType || 'Coking Coal'}
Vessel: ${data.voyage?.vessel || 'Panamax 80k DWT'}
Transit Time: ${data.optimizeData?.best_option?.transit_days || data.voyage?.transitDays || 13} days
Route: ${data.optimizeData?.best_option?.best_chain || data.voyage?.feasibleChain || 'Direct'}

FREIGHT MARKET FORECAST
-----------------------
Current Rate: ${data.forecastData?.current_value?.toFixed(2) || '1266.40'} (BDI Index)
Forecast: ${data.forecastData?.forecast_value?.toFixed(2) || '1210.50'}
Change: ${data.forecastData?.change_percent || -5}%

Multi-Horizon: ${data.forecastData?.forecasts ? Object.entries(data.forecastData.forecasts).map(([h, v]: any) => `${h}: ${f(v.expected, { decimals: 1 })}/ton`).join(', ') : `30D: ${f(20.5, { decimals: 1 })}/ton, 3M: ${f(21, { decimals: 1 })}/ton, 6M: ${f(22.5, { decimals: 1 })}/ton`}

RISK: ${data.riskData?.risk_score || 62}/100 ${data.riskData?.risk_level || 'Medium'}
COST: ${f(data.optimizeData?.best_option?.total_cost || 1987500)} ${f(data.optimizeData?.best_option?.per_ton || 26.5, { decimals: 1 })}/ton
RECOMMENDATION: ${data.aiResult?.recommendation || 'WAIT'} ${data.aiResult?.confidence || 87}%

Generated: ${new Date().toISOString()}
`;
  return reportContent;
}

export function downloadAsFile(content: string, filename: string, type: string = 'text/plain') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadForecastCSV(forecastData: any) {
  let csv = 'Horizon,Low,Expected,High,Source\n';
  csv += `Current,${forecastData?.current_value || 1266.4},${forecastData?.current_value || 1266.4},${forecastData?.current_value || 1266.4},BDI\n`;
  if (forecastData?.forecasts) {
    Object.entries(forecastData.forecasts).forEach(([h, v]: any) => {
      csv += `${h},${v.lower},${v.expected},${v.higher},Forecast\n`;
    });
  } else {
    csv += '30D,18,20.5,23,Forecast\n3M,18.5,21,24.5,Forecast\n6M,19,22.5,26,Forecast\n';
  }
  downloadAsFile(csv, `freight-forecast-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
}

export default function PDFDownloadButtons({ data }: { data: any }) {
  const { fmt } = useCurrency();
  const [downloading, setDownloading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [csvDownloading, setCsvDownloading] = useState(false);
  const [csvCompleted, setCsvCompleted] = useState(false);
  const { show: showHazy } = useLoadingHazy();

  const handlePDFDownload = async () => {
    if (downloading) return;
    const hideHazy = showHazy('Generating PDF report…', 'downloading');
    setDownloading(true);
    setCompleted(false);

    try {
      hideHazy(0.1);
      await new Promise(r => setTimeout(r, 900));
      const content = generateSaarthiPDF(data, fmt);
      hideHazy(0.45);
      const htmlContent = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Saarthi Report</title>
      <style>body{font-family:Inter,sans-serif;line-height:1.6;max-width:800px;margin:0 auto;padding:40px;color:#1e293b;background:#fff}h1{color:#0e7490;border-bottom:2px solid #0e7490;padding-bottom:12px}pre{background:#f8fafc;padding:16px;border-radius:8px;white-space:pre-wrap;font-size:12px;border:1px solid #e2e8f0}.header{background:#0e7490;color:white;padding:20px;border-radius:12px;margin-bottom:20px}</style></head>
      <body><div class="header"><h1 style="color:white;border:none;margin:0">Saarthi Report</h1><div style="opacity:0.9;margin-top:6px;font-size:12px">Generated: ${new Date().toLocaleString()}</div></div>
      <pre>${content.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre></body></html>`;
      
      hideHazy(0.7);
      setCompleted(true);
      
      downloadAsFile(htmlContent, `Saarthi-Report-${new Date().toISOString().split('T')[0]}.html`, 'text/html');
      hideHazy(0.9);
      setTimeout(() => downloadAsFile(content, `Saarthi-Report-${new Date().toISOString().split('T')[0]}.txt`, 'text/plain'), 300);
      
      setTimeout(() => {
        hideHazy();
        setDownloading(false);
        setCompleted(false);
      }, 2500);
    } catch {
      hideHazy();
      setDownloading(false);
    }
  };

  const handleCSVDownload = async () => {
    if (csvDownloading) return;
    const hideCsvHazy = showHazy('Generating CSV export…', 'downloading');
    setCsvDownloading(true);
    setCsvCompleted(false);
    hideCsvHazy(0.15);
    try {
      await new Promise(r => setTimeout(r, 700));
      hideCsvHazy(0.7);
      setCsvCompleted(true);
      downloadForecastCSV(data.forecastData);
      hideCsvHazy(0.95);
    } catch (e) {
      // never leave the overlay stuck if generation throws
      console.error('[Saarthi] CSV export failed', e);
      hideCsvHazy();
      setCsvDownloading(false);
      return;
    }
    setTimeout(() => {
      hideCsvHazy();
      setCsvDownloading(false);
      setCsvCompleted(false);
    }, 2000);
  };;

  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
      {/* Main Report Download - CARGO UNLOADING ANIMATION */}
      <motion.button 
        onClick={handlePDFDownload} 
        disabled={downloading}
        whileHover={{ scale: downloading ? 1 : 1.03, y: downloading ? 0 : -1 }}
        whileTap={{ scale: 0.97 }}
        style={{ 
          position: 'relative',
          background: downloading ? 'white' : '#0e7490', 
          color: downloading ? '#0e7490' : 'white', 
          border: `2px solid ${downloading ? '#0e7490' : '#0e7490'}`, 
          borderRadius: 12, 
          padding: downloading ? '8px 14px' : '10px 18px', 
          fontWeight: 700, 
          fontSize: 12, 
          cursor: downloading ? 'wait' : 'pointer',
          overflow: 'hidden',
          minWidth: 160,
          height: 42,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: downloading ? '0 0 0 3px rgba(14,116,144,0.1)' : '0 4px 12px rgba(14,116,144,0.2)'
        }}
      >
                {completed && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{ position: 'absolute', inset: 0, background: '#f0fdf4', zIndex: 0 }}
          />
        )}
        
        <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 8, width: '100%', justifyContent: 'center' }}>
          <AnimatePresence mode="wait">
            {downloading ? (
              completed ? (
                <motion.span
                  key="completed"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#15803d' }}
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.1 }}
                    style={{ width: 22, height: 22, borderRadius: '50%', background: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 12, fontWeight: 800 }}
                  >
                    ✓
                  </motion.div>
                  <span>Unloaded!</span>
                  <span style={{ fontSize: 16 }}>📦</span>
                </motion.span>
              ) : (
                <motion.span
                  key="downloading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                >
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#0e7490' }}>Preparing report…</span>
                </motion.span>
              )
            ) : (
              <motion.span
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <span style={{ fontSize: 14 }}>📄</span>
                Download Report
                <motion.span animate={{ x: [0, 3, 0] }} transition={{ duration: 1.2, repeat: Infinity }}>→</motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </motion.button>

      {/* CSV Export - CARGO LOADING ANIMATION */}
      <motion.button 
        onClick={handleCSVDownload}
        disabled={csvDownloading}
        whileHover={{ scale: csvDownloading ? 1 : 1.03, y: csvDownloading ? 0 : -1 }}
        whileTap={{ scale: 0.97 }}
        style={{ 
          position: 'relative',
          background: csvDownloading ? 'white' : 'white', 
          color: csvDownloading ? '#0e7490' : '#334155', 
          border: `2px solid ${csvDownloading ? '#0e7490' : '#e2e8f0'}`, 
          borderRadius: 12, 
          padding: csvDownloading ? '8px 14px' : '10px 16px', 
          fontWeight: 600, 
          fontSize: 12, 
          cursor: csvDownloading ? 'wait' : 'pointer',
          overflow: 'hidden',
          minWidth: 150,
          height: 42,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: csvDownloading ? '0 0 0 3px rgba(14,116,144,0.1)' : 'none'
        }}
      >
        
        {csvCompleted && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ position: 'absolute', inset: 0, background: '#f0fdf4', zIndex: 0 }} />
        )}
        
        <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 8, width: '100%', justifyContent: 'center' }}>
          <AnimatePresence mode="wait">
            {csvDownloading ? (
              csvCompleted ? (
                <motion.span key="csvDone" initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#15803d', fontWeight: 700 }}>
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#22c55e', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>✓</span>
                  Exported! 📊
                </motion.span>
              ) : (
                <motion.span key="csvLoading" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#0e7490' }}>Preparing export…</span>
                </motion.span>
              )
            ) : (
              <motion.span key="csvIdle" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>📊</span> Export Forecast
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </motion.button>
    </div>
  );
}
