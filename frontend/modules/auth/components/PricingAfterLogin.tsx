'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pricing, type PricingPlan } from './pricing';
import type { FreightUser } from '../lib/session';
import type { CurrencyCode } from '../lib/currency';
import { currencyPrefix, toDisplayAmount } from '../lib/currency';
import CurrencyToggle from './CurrencyToggle';
import SeaBackground from './SeaBackground';
import { PRICING_PLANS } from '@/shared/constants/maritime';

type Props = {
  user: FreightUser;
  /** Plan id carried over from the Home part's Prices page (INTERACTION.md §3). */
  initialPlan?: string | null;
  onContinue: (planName: string) => void;
};

// Home's Prices page stores ids ('day' | 'starter' | 'pro' | 'enterprise');
// this page works in plan names, so translate the hand-off on arrival.
const PLAN_NAME_BY_ID: Record<string, string> = {
  day: 'DAY PASS',
  starter: 'STARTER',
  pro: 'PROFESSIONAL',
  enterprise: 'ENTERPRISE',
};

// Canonical pricing table (shared/constants/maritime.ts), mapped to the checkout view.
const plans: PricingPlan[] = PRICING_PLANS.map((p) => ({
  name: p.name.toUpperCase(),
  price: String(p.usd),
  yearlyPrice: String(p.yearlyUsd),
  period: p.per === 'day' ? 'per day' : 'per month',
  features: p.features,
  description: p.desc,
  buttonText: `Continue with ${p.name}`,
  href: '/dashboard',
  isPopular: !!p.popular,
  fixed: p.fixed,
  ship: p.ship,
}));

export default function PricingAfterLogin({ user, initialPlan, onContinue }: Props) {
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [selectedName, setSelectedName] = useState(() => PLAN_NAME_BY_ID[initialPlan ?? ''] ?? 'PROFESSIONAL');
  const ship = (plans.find((plan) => plan.name === selectedName) ?? plans[2]).ship;
  const [mounted, setMounted] = useState(false);
  const sideLabel = user.side === 'owner' ? 'Ship Owner' : 'Shipper';

  useEffect(() => {
    setMounted(true);
    const html = document.documentElement;
    const body = document.body;
    const snapshot = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyWidth: body.style.width,
      bodyHeight: body.style.height,
    };
    const y = window.scrollY;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${y}px`;
    body.style.width = '100%';
    body.style.height = '100%';
    window.scrollTo(0, 0);
    return () => {
      html.style.overflow = snapshot.htmlOverflow;
      body.style.overflow = snapshot.bodyOverflow;
      body.style.position = snapshot.bodyPosition;
      body.style.top = snapshot.bodyTop;
      body.style.width = snapshot.bodyWidth;
      body.style.height = snapshot.bodyHeight;
      window.scrollTo(0, y);
    };
  }, []);

  const shell = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose a plan"
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 2147483000,
        overflow: 'hidden',
        background: '#041820',
      }}
    >
      <SeaBackground ship={ship} />
      <CurrencyToggle currency={currency} onChange={setCurrency} />
      <div
        style={{
          position: 'absolute',
          zIndex: 2,
          top: 72,
          right: 0,
          bottom: 0,
          left: 0,
          overflowX: 'hidden',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
        }}
      >
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 1080, margin: '0 auto 28px', padding: '8px 16px 36px' }}>
          <div style={{ color: 'white', fontSize: 13, marginBottom: 10, textAlign: 'center', textShadow: '0 2px 10px rgba(0,0,0,0.65)' }}>
            Signed in as {user.name} · {sideLabel} · {user.role}
          </div>
          <Pricing
            plans={plans}
            title="Simple, transparent pricing"
            description={'Select a plan to change the ship. Continue only when you are ready.\nSmallest to largest: Day Pass, Starter, Professional, Enterprise.'}
            currency={currency}
            selectedName={selectedName}
            onPreview={(plan) => setSelectedName(plan.name)}
            onSelect={(plan, cycle) => {
              const billedAnnually = cycle === 'annual';
              const usd = Number(billedAnnually ? plan.yearlyPrice : plan.price);
              localStorage.setItem('freightiq_plan', JSON.stringify({
                name: plan.name,
                price: plan.price,
                yearlyPrice: plan.yearlyPrice,
                period: billedAnnually ? 'per month, billed annually' : plan.period,
                cycle,
                currency,
                displayAmount: toDisplayAmount(usd, currency),
                displayPrefix: currencyPrefix(currency),
                ship: plan.ship,
              }));
              onContinue(plan.name);
            }}
          />
        </div>
      </div>
    </div>
  );

  if (!mounted) return shell;
  return createPortal(shell, document.body);
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// import { PRICING_PLANS } from '@/shared/constants/maritime';
// // Canonical pricing table (shared/constants/maritime.ts), mapped to the checkout view.
// const plans: PricingPlan[] = PRICING_PLANS.map((p) => ({
//   name: p.name.toUpperCase(),
//   price: String(p.usd),
//   yearlyPrice: String(p.yearlyUsd),
//   period: p.per === 'day' ? 'per day' : 'per month',
//   features: p.features,
//   description: p.desc,
//   buttonText: `Continue with ${p.name}`,
//   href: '/dashboard',
//   isPopular: !!p.popular,
//   fixed: p.fixed,
//   ship: p.ship,
// }));
