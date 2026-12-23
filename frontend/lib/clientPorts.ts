import { EAST_COAST_PORTS } from '@/shared/constants/maritime';

// Screen-only details for each East Coast port. Draft, berths, congestion and
// wait data come from the shared list in shared/constants/maritime.ts.
const DISPLAY_NAME: Record<string, string> = { Vizag: 'Visakhapatnam' };

const PORT_DETAILS: Record<string, { coords: string; facilities: string[]; vessels: string }> = {
  Paradip: { coords: '20.26°N, 86.65°E', facilities: ['Mechanized coal handling', '18m draft berth', 'Rail connectivity'], vessels: 'Panamax, Capesize (lighterage)' },
  Dhamra: { coords: '20.79°N, 86.88°E', facilities: ['Deep water 18m', 'Capesize direct', 'Modern conveyor'], vessels: 'Capesize, Panamax, Supramax' },
  Vizag: { coords: '17.68°N, 83.21°E', facilities: ['Lighterage hub', 'Capesize support', 'Storage 500k MT'], vessels: 'Supramax, Panamax' },
  Kakinada: { coords: '16.93°N, 82.27°E', facilities: ['Deep water port', 'Coal terminal'], vessels: 'Supramax, Panamax' },
  Krishnapatnam: { coords: '14.25°N, 80.13°E', facilities: ['Deep water 18.5m', 'Coal terminal', 'Rail connectivity'], vessels: 'Capesize, Panamax' },
  Gangavaram: { coords: '17.62°N, 83.23°E', facilities: ['Capesize capable', 'Mechanized coal berths', 'Deep water 18m'], vessels: 'Capesize, Panamax' },
  Kolkata: { coords: '22.57°N, 88.36°E', facilities: ['Riverine port', 'Tidal windows', 'Kolkata dock'], vessels: 'Handysize' },
  Haldia: { coords: '22.03°N, 88.10°E', facilities: ['Riverine port', 'Barge support'], vessels: 'Handysize, Supramax' },
};

export const CLIENT_PORTS = EAST_COAST_PORTS.map((p) => ({
  ...p,
  name: `${DISPLAY_NAME[p.name] ?? p.name}, India`,
  berth_available: p.berths,
  ...PORT_DETAILS[p.name],
}));
