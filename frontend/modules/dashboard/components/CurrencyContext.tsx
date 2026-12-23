'use client';
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { USD_TO_INR } from '@/shared/constants/maritime';

export const FX_RATE = USD_TO_INR; // INR per USD (shared rate)
export type Currency = 'USD' | 'INR';

interface CurrencyCtx {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  toggle: () => void;
  /** Format a USD amount in the active currency. */
  fmt: (usd: number, opts?: { decimals?: number; compact?: boolean }) => string;
  symbol: string;
}

const Ctx = createContext<CurrencyCtx>({
  currency: 'USD',
  setCurrency: () => {},
  toggle: () => {},
  fmt: (n, o) => (o?.decimals ? `$${n.toLocaleString('en-US', { minimumFractionDigits: o.decimals, maximumFractionDigits: o.decimals })}` : `$${Math.round(n).toLocaleString('en-US')}`),
  symbol: '$',
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>('USD');

  // Restore persisted choice after mount (avoids SSR/hydration mismatch)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('freightiq_currency');
      if (saved === 'USD' || saved === 'INR') setCurrencyState(saved);
    } catch {}
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    try { localStorage.setItem('freightiq_currency', c); } catch {}
  }, []);

  const toggle = useCallback(() => {
    setCurrency(currency === 'USD' ? 'INR' : 'USD');
  }, [currency, setCurrency]);

  const fmt = useCallback((usd: number, opts?: { decimals?: number; compact?: boolean }) => {
    const decimals = opts?.decimals ?? 0;
    if (currency === 'USD') {
      return `$${usd.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    }
    const inr = usd * FX_RATE;
    if (opts?.compact) {
      if (inr >= 1e7) return `₹${(inr / 1e7).toFixed(2)} Cr`;
      if (inr >= 1e5) return `₹${(inr / 1e5).toFixed(2)} L`;
    }
    return `₹${inr.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  }, [currency]);

  return (
    <Ctx.Provider value={{ currency, setCurrency, toggle, fmt, symbol: currency === 'USD' ? '$' : '₹' }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCurrency() {
  return useContext(Ctx);
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { USD_TO_INR } from '@/shared/constants/maritime';
// export const FX_RATE = USD_TO_INR; // INR per USD (shared rate)
