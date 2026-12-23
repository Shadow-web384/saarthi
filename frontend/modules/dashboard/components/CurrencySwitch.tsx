'use client';
import { useCurrency, FX_RATE } from './CurrencyContext';

/**
 * CurrencySwitch — $/₹ toggle for the dashboard.
 * Switches all displayed values between US Dollar and Indian Rupee
 * (shared FX rate from CurrencyContext), persisted in localStorage `freightiq_currency`.
 */
export default function CurrencySwitch({ compact = false }: { compact?: boolean }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <div
      role="group"
      aria-label="Currency switch"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: '#0f172a',
        border: '1px solid #334155',
        borderRadius: 999,
        padding: 3,
        gap: 2,
        boxShadow: '0 2px 8px rgba(15,23,42,0.25)',
      }}
      title={`Switch values between $ and ₹ (rate ${FX_RATE})`}
    >
      {(['USD', 'INR'] as const).map(c => {
        const active = currency === c;
        return (
          <button
            key={c}
            onClick={() => setCurrency(c)}
            style={{
              border: 'none',
              borderRadius: 999,
              padding: compact ? '4px 10px' : '5px 14px',
              fontSize: compact ? 10 : 11,
              fontWeight: 700,
              cursor: 'pointer',
              background: active ? '#0e7490' : 'transparent',
              color: active ? 'white' : '#94a3b8',
              transition: 'all 0.2s',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {c === 'USD' ? '$ USD' : '₹ INR'}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { useCurrency, FX_RATE } from './CurrencyContext';
// * (shared FX rate from CurrencyContext), persisted in localStorage `freightiq_currency`.
// title={`Switch values between $ and ₹ (rate ${FX_RATE})`}
