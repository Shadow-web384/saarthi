import { describe, it, expect } from 'vitest';
import { findRole, ALL_ROLES } from '@/shared/roles';
import { USD_TO_INR, PRICING_PLANS, VESSEL_BASELINES, EAST_COAST_PORTS } from '@/shared/constants/maritime';
import { CLIENT_PORTS } from '@/frontend/lib/clientPorts';
import { toDisplayAmount, currencyPrefix } from '@/frontend/modules/auth/lib/currency';
import { toCongestionLevel } from '@/frontend/modules/dashboard/components/PortCongestionBadge';
import { evaluateOperationalDetails } from '@/frontend/modules/dashboard/components/OperationalDetailsForm';

describe('roles', () => {
  it('finds a role by exact label', () => {
    const role = findRole('Bulk Cargo Buyer');
    expect(role.side).toBe('shipper');
    expect(role.label).toBe('Bulk Cargo Buyer');
  });

  it('falls back to the first role for unknown labels', () => {
    expect(findRole('Not A Role').label).toBe(ALL_ROLES[0].label);
  });

  it('has five shipper roles and five owner roles', () => {
    expect(ALL_ROLES.filter((r) => r.side === 'shipper')).toHaveLength(5);
    expect(ALL_ROLES.filter((r) => r.side === 'owner')).toHaveLength(5);
  });
});

describe('currency helpers', () => {
  it('keeps USD amounts unchanged', () => {
    expect(toDisplayAmount(10, 'USD')).toBe(10);
  });

  it('converts USD to INR with the shared rate', () => {
    expect(toDisplayAmount(10, 'INR')).toBe(Math.round(10 * USD_TO_INR));
    expect(currencyPrefix('INR')).toBe('₹');
    expect(currencyPrefix('USD')).toBe('$');
  });
});

describe('maritime constants', () => {
  it('has the four vessel classes with a draft, dwt, loa and label', () => {
    expect(Object.keys(VESSEL_BASELINES)).toEqual(['Handysize', 'Supramax', 'Panamax', 'Capesize']);
    for (const v of Object.values(VESSEL_BASELINES)) {
      expect(v.draft).toBeGreaterThan(0);
      expect(v.dwt).toBeGreaterThan(0);
      expect(v.loa).toBeGreaterThan(0);
      expect(v.label.length).toBeGreaterThan(0);
    }
  });

  it('has the four pricing plans with Professional marked popular', () => {
    expect(PRICING_PLANS.map((p) => p.id)).toEqual(['day', 'starter', 'pro', 'enterprise']);
    expect(PRICING_PLANS.filter((p) => p.popular).map((p) => p.name)).toEqual(['Professional']);
  });

  it('has one shared 8-port East Coast list with Haldia at a 10m draft', () => {
    expect(EAST_COAST_PORTS).toHaveLength(8);
    expect(CLIENT_PORTS).toHaveLength(8);
    expect(EAST_COAST_PORTS.find((p) => p.name === 'Haldia')?.draft).toBe(10.0);
  });
});

describe('toCongestionLevel', () => {
  it('maps waiting days to a level', () => {
    expect(toCongestionLevel(2.5)).toBe('High');
    expect(toCongestionLevel(1.2)).toBe('Medium');
    expect(toCongestionLevel(0.8)).toBe('Low');
  });

  it('maps status strings to a level', () => {
    expect(toCongestionLevel('Congested')).toBe('High');
    expect(toCongestionLevel('Medium')).toBe('Medium');
    expect(toCongestionLevel('Good')).toBe('Low');
    expect(toCongestionLevel('unknown')).toBe('Low');
  });
});

describe('evaluateOperationalDetails', () => {
  const base = {
    commodityType: 'Coking Coal',
    quantity: 75000,
    origin: 'Hay Point, Australia',
    discharge: 'Paradip, India • 17.5m draft • Odisha',
    draft: 14,
    bunkerPrice: 612,
    roadDistance: 18,
    vesselBaseline: 'Panamax',
    preferredPort: '',
    preferredVessel: '',
    deadline: '2026-11-15',
  };

  it('marks a fitting discharge port as optimal', () => {
    const result = evaluateOperationalDetails(base);
    expect(result.dischargeVerdict?.status).toBe('OPTIMAL');
  });

  it('blocks a vessel whose draft exceeds the discharge port', () => {
    const result = evaluateOperationalDetails({ ...base, discharge: 'Haldia, India • 10m draft • WB' });
    expect(result.dischargeVerdict?.status).toBe('BLOCKED');
  });

  it('suggests the smallest class that fits the quantity', () => {
    expect(evaluateOperationalDetails({ ...base, quantity: 30000 }).suggestedBaseline).toBe('Handysize');
    expect(evaluateOperationalDetails({ ...base, quantity: 75000 }).suggestedBaseline).toBe('Panamax');
    expect(evaluateOperationalDetails({ ...base, quantity: 200000 }).suggestedBaseline).toBe('Capesize');
  });
});
