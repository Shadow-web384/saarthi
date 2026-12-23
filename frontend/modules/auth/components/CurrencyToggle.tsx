'use client';

import type { CSSProperties } from 'react';
import type { CurrencyCode } from '../lib/currency';
import { USD_TO_INR } from '../lib/currency';

type Props = {
  currency: CurrencyCode;
  onChange: (currency: CurrencyCode) => void;
};

export default function CurrencyToggle({ currency, onChange }: Props) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 10,
        left: 10,
        zIndex: 10050,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        alignItems: 'flex-start',
      }}
    >
      <div
        role="group"
        aria-label="Currency"
        style={{
          display: 'flex',
          background: 'white',
          border: '1px solid #bae6fd',
          borderRadius: 999,
          padding: 3,
          boxShadow: '0 8px 24px rgba(14,116,144,0.16)',
        }}
      >
        <button type="button" aria-pressed={currency === 'USD'} onClick={() => onChange('USD')} style={pillStyle(currency === 'USD')}>
          $ Dollar
        </button>
        <button type="button" aria-pressed={currency === 'INR'} onClick={() => onChange('INR')} style={pillStyle(currency === 'INR')}>
          ₹ Rupee
        </button>
      </div>
      <div style={{ fontSize: 10, color: '#0e7490', background: 'rgba(255,255,255,0.92)', borderRadius: 999, padding: '2px 8px', fontWeight: 600 }}>
        $1 = ₹{USD_TO_INR}
      </div>
    </div>
  );
}

function pillStyle(active: boolean): CSSProperties {
  return {
    border: 'none',
    borderRadius: 999,
    padding: '7px 10px',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    background: active ? '#0e7490' : 'transparent',
    color: active ? 'white' : '#0f172a',
  };
}
