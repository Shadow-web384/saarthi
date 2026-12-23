export type RoleSide = 'shipper' | 'owner';

export type AuthRole = {
  id: string;
  label: string;
  icon: string;
  desc: string;
  side: RoleSide;
};

export const ROLE_GROUPS: { id: RoleSide; label: string; hint: string; roles: AuthRole[] }[] = [
  {
    id: 'shipper',
    label: 'Shipper',
    hint: 'Cargo side · bookings, procurement, and cargo overview',
    roles: [
      { id: 'bulk_buyer', label: 'Bulk Cargo Buyer', icon: '📦', desc: 'Buy and move bulk cargo', side: 'shipper' },
      { id: 'procurement', label: 'Procurement Manager', icon: '📋', desc: 'Source freight and contracts', side: 'shipper' },
      { id: 'trader', label: 'Trader', icon: '💹', desc: 'Trading and market positions', side: 'shipper' },
      { id: 'charterer', label: 'Charterer', icon: '📄', desc: 'Charter vessels for cargo', side: 'shipper' },
      { id: 'ops', label: 'Operations Manager', icon: '⚓', desc: 'Voyage planning and execution', side: 'shipper' },
    ],
  },
  {
    id: 'owner',
    label: 'Ship Owner',
    hint: 'Tonnage side · fleet employment and owner overview',
    roles: [
      { id: 'owner', label: 'Ship Owner', icon: '🚢', desc: 'Own and employ tonnage', side: 'owner' },
      { id: 'fleet', label: 'Fleet Manager', icon: '🗂️', desc: 'Fleet utilization and ops', side: 'owner' },
      { id: 'chartering_mgr', label: 'Chartering Manager', icon: '📝', desc: 'Fix ships and cargoes', side: 'owner' },
      { id: 'broker', label: 'Broker', icon: '🤝', desc: 'Match cargo with ships', side: 'owner' },
      { id: 'analyst', label: 'Analyst', icon: '📊', desc: 'Market intelligence', side: 'owner' },
    ],
  },
];

export const ALL_ROLES = ROLE_GROUPS.flatMap((group) => group.roles);

export function findRole(label: string) {
  return ALL_ROLES.find((role) => role.label === label) || ALL_ROLES[0];
}
