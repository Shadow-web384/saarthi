'use client';

import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import NumberFlow from '@number-flow/react';
import { Check, Star } from 'lucide-react';
import { cva } from 'class-variance-authority';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '../../../lib/utils';
import { currencyPrefix, toDisplayAmount, type CurrencyCode } from '../lib/currency';
import type { ShipSize } from './SeaBackground';

export type PricingPlan = {
  name: string;
  price: string;
  yearlyPrice: string;
  period: string;
  features: string[];
  description: string;
  buttonText: string;
  href: string;
  isPopular: boolean;
  fixed?: boolean;
  ship: ShipSize;
};

type PricingProps = {
  plans: PricingPlan[];
  title: string;
  description: string;
  currency?: CurrencyCode;
  selectedName?: string;
  onPreview?: (plan: PricingPlan) => void;
  onSelect?: (plan: PricingPlan, cycle: 'monthly' | 'annual' | 'day') => void;
};

const planButton = cva(
  'inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition',
  {
    variants: {
      popular: {
        true: 'bg-cyan-300 text-slate-950',
        false: 'bg-white/10 text-white',
      },
    },
    defaultVariants: { popular: false },
  }
);

function PricingCard({
  plan,
  annual,
  index,
  currency,
  selected,
  onPreview,
  onSelect,
}: {
  plan: PricingPlan;
  annual: boolean;
  index: number;
  currency: CurrencyCode;
  selected: boolean;
  onPreview?: (plan: PricingPlan) => void;
  onSelect?: PricingProps['onSelect'];
}) {
  const usd = plan.fixed ? Number(plan.price) : Number(annual ? plan.yearlyPrice : plan.price);
  const amount = toDisplayAmount(usd, currency);
  const cycle = plan.fixed ? 'day' : annual ? 'annual' : 'monthly';

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={() => onPreview?.(plan)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onPreview?.(plan);
        }
      }}
      className={cn('relative flex flex-col rounded-2xl border p-5', selected ? 'border-cyan-300' : 'border-white/15')}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 18,
        padding: 18,
        cursor: 'pointer',
        background: selected ? 'rgba(8, 32, 48, 0.86)' : 'rgba(6, 18, 30, 0.72)',
        border: selected ? '2px solid #67e8f9' : '1px solid rgba(255,255,255,0.16)',
        boxShadow: selected ? '0 0 0 3px rgba(103,232,249,0.28), 0 18px 40px rgba(2, 12, 24, 0.35)' : '0 16px 40px rgba(2, 12, 24, 0.28)',
        backdropFilter: 'blur(8px)',
      }}
    >
      {plan.isPopular && (
        <div style={{ position: 'absolute', top: -12, right: 16, display: 'flex', alignItems: 'center', gap: 4, background: '#67e8f9', color: '#0f172a', borderRadius: 99, padding: '4px 8px', fontSize: 11, fontWeight: 800 }}>
          <Star size={12} fill="#0f172a" /> Most Popular
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ fontSize: 12, letterSpacing: '0.08em', fontWeight: 800, color: '#a5f3fc' }}>{plan.name}</div>
        {selected && <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.04em', color: '#0f172a', background: '#67e8f9', borderRadius: 99, padding: '2px 7px' }}>Selected</span>}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, marginTop: 12, color: 'white' }}>
        <NumberFlow
          value={amount}
          prefix={currencyPrefix(currency)}
          style={{ fontSize: currency === 'INR' ? 32 : 40, fontWeight: 800, lineHeight: 1 }}
        />
        <span style={{ marginBottom: 4, color: '#94a3b8', fontSize: 13 }}>{plan.period}</span>
      </div>
      <p style={{ color: '#cbd5e1', fontSize: 13, minHeight: 40, marginTop: 10 }}>{plan.description}</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {plan.features.map((feature) => (
          <li key={feature} style={{ display: 'flex', gap: 8, color: '#e2e8f0', fontSize: 13 }}>
            <Check size={16} color="#67e8f9" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Slot>
        <button
          type="button"
          className={planButton({ popular: plan.isPopular })}
          onClick={(event) => {
            event.stopPropagation();
            onSelect?.(plan, cycle);
          }}
          style={{
            marginTop: 'auto',
            width: '100%',
            border: 'none',
            borderRadius: 12,
            padding: '12px 14px',
            fontWeight: 700,
            cursor: 'pointer',
            background: plan.isPopular ? '#67e8f9' : 'rgba(255,255,255,0.12)',
            color: plan.isPopular ? '#0f172a' : 'white',
          }}
        >
          {plan.buttonText}
        </button>
      </Slot>
    </motion.article>
  );
}

export function Pricing({ plans, title, description, currency = 'USD', selectedName, onPreview, onSelect }: PricingProps) {
  const [annual, setAnnual] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const subscriptionPlans = useMemo(() => plans.filter((plan) => !plan.fixed), [plans]);
  const dayPlan = plans.find((plan) => plan.fixed);

  const switchCycle = (nextAnnual: boolean) => {
    if (nextAnnual === annual) return;
    setAnnual(nextAnnual);
    if (nextAnnual && toggleRef.current) {
      const rect = toggleRef.current.getBoundingClientRect();
      confetti({
        particleCount: 90,
        spread: 70,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
        colors: ['#67e8f9', '#ffffff', '#0e7490', '#fde68a'],
      });
    }
  };

  return (
    <div style={{ position: 'relative', color: 'white', padding: '8px 4px 12px' }}>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 18px' }}>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 800, textShadow: '0 2px 12px rgba(0,0,0,0.55)' }}>{title}</h2>
          <p style={{ color: '#f8fafc', fontSize: 14, whiteSpace: 'pre-line', marginTop: 8, textShadow: '0 2px 8px rgba(0,0,0,0.55)' }}>{description}</p>
          <div style={{ display: 'inline-flex', marginTop: 16, background: 'rgba(8,20,32,0.55)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 999, padding: 4 }}>
            <button type="button" onClick={() => switchCycle(false)} style={toggleStyle(!annual)}>Monthly</button>
            <button ref={toggleRef} type="button" onClick={() => switchCycle(true)} style={toggleStyle(annual)}>Annual</button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
          {dayPlan && <PricingCard plan={dayPlan} annual={annual} index={0} currency={currency} selected={selectedName === dayPlan.name} onPreview={onPreview} onSelect={onSelect} />}
          {subscriptionPlans.map((plan, index) => (
            <PricingCard key={plan.name} plan={plan} annual={annual} index={index + 1} currency={currency} selected={selectedName === plan.name} onPreview={onPreview} onSelect={onSelect} />
          ))}
        </div>
      </div>
    </div>
  );
}

function toggleStyle(active: boolean): CSSProperties {
  return {
    border: 'none',
    borderRadius: 999,
    padding: '8px 14px',
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
    background: active ? 'white' : 'transparent',
    color: active ? '#0f172a' : '#e2e8f0',
  };
}
