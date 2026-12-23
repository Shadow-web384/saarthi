// Single source of truth for maritime constants used by Home, Auth and Dashboard.
// Dominant values chosen from the audit: FX 95.88, Haldia draft 10.0m, one pricing table.

export const USD_TO_INR = 95.88;

export type VesselBaseline = { draft: number; dwt: number; loa: number; label: string };

export const VESSEL_BASELINES: Record<string, VesselBaseline> = {
  Handysize: { draft: 10.5, dwt: 32000, loa: 190, label: 'Handysize 32k' },
  Supramax: { draft: 12.8, dwt: 58000, loa: 190, label: 'Supramax 58k' },
  Panamax: { draft: 14.0, dwt: 80000, loa: 225, label: 'Panamax 80k' },
  Capesize: { draft: 17.0, dwt: 180000, loa: 290, label: 'Capesize 180k' },
};

export type CoastPort = {
  name: string;
  lat: number;
  lon: number;
  draft: number;
  max_dwt: number;
  berths: number;
  waiting_hours: number;
  congestion_days: number;
  status: 'Good' | 'Medium' | 'Congested';
  state: string;
  cargo: string[];
  loa: number;
  remark: string;
  x: number;
  y: number;
};

export const EAST_COAST_PORTS: CoastPort[] = [
  { name: 'Paradip', lat: 20.26, lon: 86.65, draft: 17.5, max_dwt: 150000, berths: 3, waiting_hours: 28, congestion_days: 1.2, status: 'Good', state: 'Odisha', cargo: ['Coal', 'Iron Ore'], loa: 280, remark: 'Recommended for Panamax', x: 200, y: 90 },
  { name: 'Dhamra', lat: 20.77, lon: 86.95, draft: 18.0, max_dwt: 180000, berths: 4, waiting_hours: 18, congestion_days: 0.8, status: 'Good', state: 'Odisha', cargo: ['Coal', 'Iron Ore'], loa: 320, remark: 'Deepest - Capesize direct', x: 190, y: 120 },
  { name: 'Vizag', lat: 17.68, lon: 83.21, draft: 16.5, max_dwt: 120000, berths: 2, waiting_hours: 42, congestion_days: 1.8, status: 'Medium', state: 'AP', cargo: ['Coal', 'Bauxite'], loa: 260, remark: 'Lighterage hub', x: 185, y: 165 },
  { name: 'Kakinada', lat: 16.93, lon: 82.23, draft: 13.0, max_dwt: 80000, berths: 2, waiting_hours: 36, congestion_days: 1.5, status: 'Medium', state: 'AP', cargo: ['Coal', 'Fertilizer'], loa: 230, remark: '14.5m anchorage', x: 190, y: 200 },
  { name: 'Krishnapatnam', lat: 14.25, lon: 80.13, draft: 18.5, max_dwt: 150000, berths: 2, waiting_hours: 24, congestion_days: 1.0, status: 'Good', state: 'AP', cargo: ['Coal', 'Iron Ore'], loa: 300, remark: 'Deep water', x: 200, y: 235 },
  { name: 'Gangavaram', lat: 17.62, lon: 83.23, draft: 18.0, max_dwt: 180000, berths: 2, waiting_hours: 20, congestion_days: 0.9, status: 'Good', state: 'AP', cargo: ['Coal'], loa: 310, remark: 'Capesize capable', x: 210, y: 265 },
  { name: 'Kolkata', lat: 22.57, lon: 88.36, draft: 9.0, max_dwt: 40000, berths: 2, waiting_hours: 48, congestion_days: 2.0, status: 'Congested', state: 'WB', cargo: ['Containers', 'Break-bulk'], loa: 172, remark: 'Riverine - tidal windows', x: 230, y: 35 },
  { name: 'Haldia', lat: 22.03, lon: 88.06, draft: 10.0, max_dwt: 50000, berths: 1, waiting_hours: 60, congestion_days: 2.5, status: 'Congested', state: 'WB', cargo: ['Coal', 'POL'], loa: 180, remark: 'Draft restricted - barges only', x: 220, y: 50 },
];

export const HAY_POINT = { lat: -21.28, lon: 149.30, name: 'Hay Point', draft: 19, remark: 'Coal Hub • 5 berths', x: 400, y: 230 };

export type PlanId = 'day' | 'starter' | 'pro' | 'enterprise';
export type PricingPlanSpec = {
  id: PlanId;
  name: string;
  usd: number;
  yearlyUsd: number;
  per: 'day' | 'mo';
  desc: string;
  popular?: boolean;
  features: string[];
  ship: 'smallest' | 'small' | 'large' | 'largest';
  fixed?: boolean;
};

export const PRICING_PLANS: PricingPlanSpec[] = [
  {
    id: 'day', name: 'Day Pass', usd: 5, yearlyUsd: 5, per: 'day',
    desc: 'Pay only for the days you are on the desk.',
    features: ['Workspace for 24 hours', 'One active role', 'East coast port board', 'Email support'],
    ship: 'smallest', fixed: true,
  },
  {
    id: 'starter', name: 'Starter', usd: 50, yearlyUsd: 40, per: 'mo',
    desc: 'For a single desk getting started.',
    features: ['Up to 10 voyages', 'Basic market board', '48-hour support', 'Role-based overview'],
    ship: 'small',
  },
  {
    id: 'pro', name: 'Professional', usd: 99, yearlyUsd: 79, per: 'mo', popular: true,
    desc: 'The plan most chartering desks pick.',
    features: ['Unlimited voyages', 'Shipper or owner overview', 'Priority desk', 'Team seats', 'API access'],
    ship: 'large',
  },
  {
    id: 'enterprise', name: 'Enterprise', usd: 299, yearlyUsd: 239, per: 'mo',
    desc: 'Fleet command for multi-desk operators.',
    features: ['Multi-team workspaces', 'Custom corridors + API', 'Priority data refresh', 'Dedicated marine analyst'],
    ship: 'largest',
  },
];
