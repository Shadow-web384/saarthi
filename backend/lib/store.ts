// Server-side in-memory store for API routes (no external DB required).
// Data lives for the lifetime of the server process.

import type { RoleSide } from '@/shared/roles';

export type StoredUser = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: string;
  side: RoleSide;
  org: string;
  plan: string;
  createdAt: string;
};

export type Contract = {
  id: string;
  route: string;
  vessel: string;
  cargo: string;
  usd: number;
  type: string;
  status: string;
  progress: number;
  saving: string;
  start: string;
  end: string;
};

export type Alert = {
  id: number;
  severity: 'High' | 'Medium' | 'Low';
  title: string;
  desc: string;
  time: string;
  route: string;
  action: string;
  read: boolean;
};

export const db = {
  users: new Map<string, StoredUser>(),
  contracts: [
    { id: 'COA-2026-001', route: 'Hay Point → Paradip', vessel: 'Panamax 80k DWT', cargo: '75k MT Coking Coal', usd: 1780000, status: 'Ongoing', progress: 65, start: '2026-10-15', end: '2026-11-15', type: 'COA', saving: '11.8%' },
    { id: 'SPOT-2026-042', route: 'Richards Bay → Vizag', vessel: 'Supramax 58k DWT', cargo: '55k MT Thermal Coal', usd: 1450000, status: 'Completed', progress: 100, start: '2026-09-01', end: '2026-09-18', type: 'Spot', saving: '0%' },
    { id: 'COA-2026-002', route: 'Hay Point → Dhamra', vessel: 'Capesize 170k DWT', cargo: '150k MT Iron Ore', usd: 3200000, status: 'Ongoing', progress: 30, start: '2026-11-01', end: '2026-12-10', type: 'COA', saving: '14.2%' },
    { id: 'TC-2026-011', route: 'Vancouver → Kakinada', vessel: 'Handysize 32k DWT', cargo: '30k MT Grain', usd: 890000, status: 'Completed', progress: 100, start: '2026-08-10', end: '2026-08-28', type: 'Time Charter', saving: '6.5%' },
  ] as Contract[],
  alerts: [
    { id: 1, severity: 'High', title: 'Freight Rate Increase +12% on Australia → Paradip', desc: 'Baltic Dry Index increased due to port congestion at Hay Point.', time: '2 hours ago', route: 'Hay Point → Paradip', action: 'WAIT', read: false },
    { id: 2, severity: 'Medium', title: 'Vessel Delay at Visakhapatnam', desc: 'Panamax availability reduced, waiting time increased to 3.2 days. Consider alternate port Dhamra.', time: '5 hours ago', route: 'Vizag', action: 'Alternate Port', read: false },
    { id: 3, severity: 'High', title: 'Weather Advisory: Bay of Bengal', desc: 'Low pressure system near Paradip, wind 45km/h, wave height 2.8m. Expected delay +2 days.', time: '8 hours ago', route: 'East Coast', action: 'Add Buffer', read: true },
    { id: 4, severity: 'Low', title: 'Port Availability Improved at Dhamra', desc: 'Congestion reduced to 0.8 days, 4 berths available. Draft 18m supports Capesize vessels.', time: '1 day ago', route: 'Dhamra', action: 'BOOK', read: true },
  ] as Alert[],
};

export function errorResponse(code: string, message: string, status: number, details?: unknown) {
  return Response.json({ error: { code, message, details } }, { status });
}
