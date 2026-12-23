export type CurrencyCode = 'USD' | 'INR';

import { USD_TO_INR } from '@/shared/constants/maritime';

/** USD/INR spot rate from the single shared constants file. */
export { USD_TO_INR };

export function toDisplayAmount(usd: number, currency: CurrencyCode) {
  if (currency === 'INR') return Math.round(usd * USD_TO_INR);
  return usd;
}

export function currencyPrefix(currency: CurrencyCode) {
  return currency === 'INR' ? '₹' : '$';
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { USD_TO_INR } from '@/shared/constants/maritime';
// /** Single shared USD/INR rate (see shared/constants/maritime.ts). */
// export { USD_TO_INR };
