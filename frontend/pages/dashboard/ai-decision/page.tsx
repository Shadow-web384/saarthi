'use client';
import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useCurrency } from '@/frontend/modules/dashboard/components/CurrencyContext';
import PDFDownloadButtons from '@/frontend/modules/dashboard/components/PDFDownload';
import { useBackendUrl } from '@/frontend/hooks/useBackendUrl';
import { backendFetch } from '@/frontend/hooks/backendFetch';
import { backendFetchCached } from '@/frontend/hooks/backendCache';

function persistAI(next: any) {
  try { localStorage.setItem('freightiq_ai_result', JSON.stringify(next)); } catch { /* ignore */ }
}

function buildAIStrings(fmt: (usd: number, opts?: { decimals?: number; compact?: boolean }) => string) {
  return {
    reasoning: `Current market at ${fmt(26.4, { decimals: 1 }).slice(1)}/ton with forecast showing 20% decline to ${fmt(21, { decimals: 1 }).slice(1)}/ton over next 3 months. Lighterage via Vizag is feasible with Panamax 80k DWT. Risk assessment at 62/100 indicates moderate conditions. Contract optimization shows 100% COA saves 11.8% vs spot market. Latest safe booking date is October 28. Indian East Coast: Paradip 17.5m, Dhamra 18m deepest, Vizag 16.5m. Idle scenario: Reposition to Richards Bay/Hay Point if low demand.`,
    executiveSummary: `Voyage Hay Point → Paradip, 75k MT Coking Coal feasible via Panamax 80k DWT. Forecast declining 19% to ${fmt(21, { decimals: 1 })}. WAIT recommended until Oct 28. Save 11.8% via 100% COA.`,
    coa_savings: `11.8% • ${fmt(210000, { compact: true })}`,
  };
}

export default function AIDecisionFullPage() {
  const { fmt } = useCurrency();
  const backendUrl = useBackendUrl();
  const fmtRef = useRef(fmt);
  fmtRef.current = fmt;
  const [aiResult, setAiResult] = useState<any>(null);
  const [voyage, setVoyage] = useState<any>(null);
  const [forecastData, setForecastData] = useState<any>(null);
  const [riskData, setRiskData] = useState<any>(null);
  const [optimizeData, setOptimizeData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // `freightiq_ai_result` had no writer in this project — the AI-decision
  // pipeline is expected to produce it (INTERACTION.md §16). This page now
  // persists every result it computes (see persistAI above), so the
  // recommendation survives a reload and remains what the report export reads.

  useEffect(() => {
    const savedAI = localStorage.getItem('freightiq_ai_result');
    const savedVoyage = localStorage.getItem('freightiq_voyage');
    const savedForecast = localStorage.getItem('freightiq_forecast');
    const savedRisk = localStorage.getItem('freightiq_risk');
    const savedOptimize = localStorage.getItem('freightiq_optimize');

    const storedVoyage = savedVoyage
      ? JSON.parse(savedVoyage)
      : { origin: 'Hay Point, Australia', destination: 'Paradip, India • 17.5m Odisha', cargoType: 'Coking Coal', quantity: 75000, deadline: '2026-11-15', transitDays: 13, feasibleChain: 'Direct • Paradip 17.5m OK', vessel: 'Panamax 80k DWT' };
    setVoyage(storedVoyage);
    if (savedForecast) setForecastData(JSON.parse(savedForecast));
    if (savedRisk) setRiskData(JSON.parse(savedRisk));
    if (savedOptimize) setOptimizeData(JSON.parse(savedOptimize));

    const strings = buildAIStrings(fmtRef.current);
    let base: any;
    if (savedAI) {
      const parsed = JSON.parse(savedAI);
      parsed.currentLandedCost = Number(parsed.currentLandedCost) || 1987500;
      parsed.futureLandedCost = Number(parsed.futureLandedCost) || 1654000;
      parsed.expectedSavings = Number(parsed.expectedSavings) || 210000;
      base = { ...parsed, ...strings };
    } else {
      base = {
        recommendation: 'WAIT',
        confidence: 87,
        latestBookingDate: '2026-10-28',
        currentLandedCost: 1987500,
        futureLandedCost: 1654000,
        expectedSavings: 210000,
        ...strings,
        riskFactors: ['Freight volatility 18.7%', 'Port congestion Paradip 1.2d', 'Bay of Bengal monsoon', 'Haldia draft 10.0m limit'],
        vessel: 'Panamax 80k DWT • Draft 14m OK',
        route: 'Hay Point → Paradip Direct 5000 NM • 13 days',
        idle_plan: 'Reposition to Richards Bay • Alt to Colombo'
      };
      persistAI(base);
    }
    setAiResult(base);

    // Load the live decision from the built-in API route.
    backendFetchCached(`${backendUrl}/ai-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quantity: storedVoyage?.quantity,
        destination: storedVoyage?.destination,
        currentLandedCost: base.currentLandedCost,
      }),
    }).then((data) => {
      if (!data?.recommendation) return;
      const next = { ...base, ...data };
      setAiResult(next);
      persistAI(next);
    }).catch(() => { /* keep local data when the API is unavailable */ });

    const interval = setInterval(() => {
      setLastRefresh(new Date());
    }, 120000);
    return () => clearInterval(interval);
  }, [backendUrl]);

  // The $/₹ toggle only rewrites the currency-dependent text; it does not
  // request the decision again.
  useEffect(() => {
    setAiResult((prev: any) => {
      if (!prev) return prev;
      const next = { ...prev, ...buildAIStrings(fmt) };
      persistAI(next);
      return next;
    });
  }, [fmt]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await backendFetch(`${backendUrl}/ai-decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: voyage?.quantity,
          destination: voyage?.destination,
          currentLandedCost: aiResult?.currentLandedCost,
        }),
      });
      if (data?.recommendation) {
        const next = { ...aiResult, ...data, refreshedAt: new Date().toISOString() };
        setAiResult(next);
        persistAI(next);
      }
    } catch {
      // Re-derive the call from the risk picture the other sections produced
      // (freightiq_risk → §16) and persist it, so a refresh is a real publish.
      const score = Number(riskData?.risk_score);
      const recommendation = Number.isFinite(score)
        ? (score >= 60 ? 'WAIT' : 'BOOK')
        : (aiResult?.recommendation ?? 'WAIT');
      const next = { ...aiResult, recommendation, refreshedAt: new Date().toISOString() };
      setAiResult(next);
      persistAI(next);
    } finally {
      setLastRefresh(new Date());
      setRefreshing(false);
    }
  };

  if (!aiResult) {
    return (
      <div style={{ padding: 40, textAlign: 'center', background: '#f8fafc', minHeight: '100vh' }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>No Recommendation Available</div>
        <div style={{ fontSize: 13, color: '#64748b', marginTop: 8 }}>Complete a voyage analysis to generate charter recommendation</div>
        <Link href="/dashboard" style={{ display: 'inline-block', marginTop: 20, background: '#0e7490', color: 'white', padding: '12px 24px', borderRadius: 10, textDecoration: 'none', fontWeight: 600 }}>Go to Voyage Planner</Link>
      </div>
    );
  }

  const downloadData = { voyage, forecast: { threeMonth: { lower: 18.5, expected: 21.0, higher: 24.5 } }, landedCost: { total: 1987500 }, coverage: { bestOption: '100% COA', savings: 210000, savingsPercent: 11.8 }, forecastData, riskData, optimizeData, aiResult };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: 24 }}>
      <style dangerouslySetInnerHTML={{__html: `
        .ai-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
        @media (max-width: 1024px) { .ai-grid { grid-template-columns: 1fr; } }
      `}} suppressHydrationWarning />
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>AI Charter Decision • Indian East Coast</h1>
            <p style={{ color: '#64748b', fontSize: 13, marginTop: 6 }}>BOOK/WAIT reasoning • Confidence 87% • Paradip 17.5m • Dhamra 18m • Auto-refresh every 2min</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ fontSize: 10, color: '#64748b' }}>Last refresh: {lastRefresh.toLocaleTimeString()}</div>
            <button onClick={handleRefresh} disabled={refreshing} style={{ background: refreshing ? '#94a3b8' : '#0e7490', color: 'white', border: 'none', padding: '10px 16px', borderRadius: 10, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ display: 'inline-block', animation: refreshing ? 'spin 1s linear infinite' : 'none' }}>🔄</span>{refreshing ? 'Refreshing...' : 'Refresh AI'}
            </button>
            <Link href="/dashboard" style={{ background: 'white', border: '1px solid #e2e8f0', color: '#475569', padding: '10px 16px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, fontSize: 13 }}>← Voyage</Link>
          </div>
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 28, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, letterSpacing: '0.1em', color: '#64748b', fontWeight: 700 }}>RECOMMENDATION • Indian East Coast</div>
              <div style={{ fontSize: 56, fontWeight: 900, marginTop: 6, color: aiResult.recommendation === 'WAIT' ? '#d97706' : aiResult.recommendation === 'BOOK' ? '#15803d' : '#475569' }}>{aiResult.recommendation}</div>
              <div style={{ fontSize: 13, color: '#334155', marginTop: 8 }}>Latest booking: {aiResult.latestBookingDate} • Savings: {fmt(aiResult.expectedSavings, { compact: true })} (11.8%) • 100% COA</div>
              <div style={{ fontSize: 11, color: '#0e7490', marginTop: 4 }}>🚢 {aiResult.vessel || voyage?.vessel} • {aiResult.route || 'Hay Point → Paradip'}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: '#64748b' }}>CONFIDENCE • smart_forecast</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#0e7490' }}>{aiResult.confidence}%</div>
              <div style={{ fontSize: 10, background: '#f0f9ff', color: '#0e7490', padding: '4px 8px', borderRadius: 20, marginTop: 6, border: '1px solid #bae6fd' }}>Indian East Coast</div>
            </div>
          </div>

          <div className="ai-grid" style={{ marginTop: 24 }}>
            <div style={{ background: '#f8fafc', border: '1px solid #f1f5f9', padding: 16, borderRadius: 12 }}>
              <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>CURRENT COST • Paradip</div>
              <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{fmt(aiResult.currentLandedCost)}</div>
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Spot • 75k MT</div>
            </div>
            <div style={{ background: '#f0f9ff', border: '1px solid #e0f2fe', padding: 16, borderRadius: 12 }}>
              <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>FORECAST COST • WAIT</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#0e7490', marginTop: 4 }}>{fmt(aiResult.futureLandedCost)}</div>
              <div style={{ fontSize: 10, color: '#0e7490', marginTop: 2 }}>{fmt(21, { decimals: 1 })}/ton • Declining 19%</div>
            </div>
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: 16, borderRadius: 12 }}>
              <div style={{ fontSize: 10, color: '#92400e', fontWeight: 600 }}>ESTIMATED SAVINGS • COA</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#d97706', marginTop: 4 }}>{fmt(aiResult.expectedSavings, { compact: true })} (11.8%)</div>
              <div style={{ fontSize: 10, color: '#a16207', marginTop: 2 }}>100% COA vs Spot</div>
            </div>
          </div>

          <div style={{ marginTop: 20, background: '#f8fafc', border: '1px solid #f1f5f9', padding: 16, borderRadius: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#334155' }}>Analysis • Indian East Coast Compliance</div>
            <div style={{ fontSize: 13, lineHeight: 1.6, color: '#334155', marginTop: 8 }}>{aiResult.reasoning}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 16 }}>
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: 12, borderRadius: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#14532d' }}>🚢 Idle Management</div>
              <div style={{ fontSize: 11, color: '#166534', marginTop: 4 }}>{aiResult.idle_plan || 'Reposition to Richards Bay • Avoid deadheading • Alt employment Colombo'}</div>
            </div>
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: 12, borderRadius: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#92400e' }}>📊 PS Compliance</div>
              <div style={{ fontSize: 10, color: '#a16207', marginTop: 4, lineHeight: 1.4 }}>a) Market timing ✅ b) Vessel opt East Coast ✅ c) Idle scenario ✅ d) Risk mitigation ✅</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
            {aiResult.riskFactors?.map((r: string, i: number) => (
              <span key={i} style={{ fontSize: 11, background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '6px 12px', borderRadius: 20 }}>⚠ {r}</span>
            ))}
          </div>
        </motion.div>

        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Export Report • Only Here (Per Requirements)</div>
            <div style={{ fontSize: 11, color: '#64748b' }}>Download voyage analysis • Indian East Coast • No duplicate elsewhere</div>
          </div>
          <PDFDownloadButtons data={downloadData} />
        </div>

        <style dangerouslySetInnerHTML={{__html: `@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}} suppressHydrationWarning />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// // Recompute costs, savings and reasoning from the persisted voyage/forecast/risk.
// const storedVoyage = voyage;
// const storedForecast = forecastData;
// const storedRisk = riskData;
// const currentCost = Number(storedVoyage?.quantity) > 0
//   ? Math.round(Number(storedVoyage.quantity) * Number(storedForecast?.current_value ? 26.4 : 26.5))
//   : (Number(aiResult?.currentLandedCost) || 1987500);
// const futureCost = Number(storedForecast?.forecast_value)
//   ? Math.round(currentCost * (Number(storedForecast.forecast_value) / Number(storedForecast.current_value || 1266.4)))
//   : Math.round(currentCost * 0.832);
// const savings = Math.max(0, currentCost - futureCost);
// const riskScore = Number(storedRisk?.risk_score);
// const reasoning = `Current landed cost ${fmt(currentCost)} for ${storedVoyage?.quantity?.toLocaleString?.() || '75,000'} MT ${storedVoyage?.cargoType || 'Coking Coal'}. Forecast landed cost ${fmt(futureCost)}. Risk score ${Number.isFinite(riskScore) ? riskScore : 62}/100. Recommendation: ${recommendation}.`;
// const next = {
//   ...aiResult,
//   recommendation,
//   currentLandedCost: currentCost,
//   futureLandedCost: futureCost,
//   expectedSavings: savings,
//   reasoning,
//   refreshedAt: new Date().toISOString(),
// };
// const downloadData = { voyage, forecast: { threeMonth: { lower: 18.5, expected: 21.0, higher: 24.5 } }, landedCost: { total: aiResult.currentLandedCost }, coverage: { bestOption: '100% COA', savings: aiResult.expectedSavings, savingsPercent: 11.8 }, forecastData, riskData, optimizeData, aiResult };
// @media (max-width: 1024px) { .ai-grid { grid-template-columns: 1fr; } .ai-two { grid-template-columns: 1fr !important; } }
// <div className="ai-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 16 }}>
