/**
 * Shape adapters for API responses.
 *
 * Some dashboard screens render mock rows first. The built-in API routes
 * return a slightly different shape (for example `saving` instead of
 * `savings`, or `berths` instead of `berth_available`). These helpers keep
 * the screen shape stable when live API data replaces the mock rows, without
 * changing the API contract itself.
 */

type AnyRow = Record<string, any>;

const PORT_ALIASES: Record<string, string> = {
  Vizag: 'Visakhapatnam',
};

export function portBaseName(name: unknown): string {
  return String(name ?? '').split(',')[0].split('•')[0].trim();
}

/** Accept a contract row with either `saving` or `savings`. */
export function normalizeContractRow(row: AnyRow): AnyRow {
  const saving = row?.saving ?? row?.savings;
  return {
    ...row,
    saving,
    savings: row?.savings ?? saving,
  };
}

/** Merge one API port row onto the matching screen default row. */
export function normalizePortRow(row: AnyRow, defaults: AnyRow[] = []): AnyRow {
  const apiName = String(row?.name ?? '');
  const base = portBaseName(apiName);
  const lookup = PORT_ALIASES[base] ?? base;
  const match = defaults.find((d) => portBaseName(d?.name) === lookup) ?? null;
  return {
    ...(match ?? {}),
    ...row,
    name: apiName.includes(',') ? apiName : `${base}, India`,
    berth_available: row?.berth_available ?? row?.berths ?? match?.berth_available,
    coords: row?.coords ?? match?.coords ?? '',
    facilities: row?.facilities ?? match?.facilities,
    vessels: row?.vessels ?? match?.vessels ?? '—',
  };
}

export function normalizePorts(rows: unknown, defaults: AnyRow[] = []): AnyRow[] {
  const list = Array.isArray(rows) ? rows : (rows as AnyRow | null)?.ports;
  if (!Array.isArray(list)) return [];
  return list.map((row) => normalizePortRow(row, defaults));
}

/** Keep the origin port object shape when the API returns a plain name. */
export function mergeOriginPort(current: AnyRow, apiOrigin: unknown): AnyRow {
  const name = typeof apiOrigin === 'string' ? apiOrigin : (apiOrigin as AnyRow | null)?.name;
  return name ? { ...current, name } : current;
}

/** Keep the destination port object shape when the API returns a plain name. */
export function mergeDestinationPort(current: AnyRow, apiDestination: unknown, ports: AnyRow[] = []): AnyRow {
  const raw = typeof apiDestination === 'string' ? apiDestination : (apiDestination as AnyRow | null)?.name;
  if (!raw) return current;
  const base = portBaseName(raw);
  const match = ports.find((p) => portBaseName(p?.name) === base);
  return {
    ...current,
    name: `${base}, India`,
    coords: match ? [match.lat, match.lon] : current?.coords,
  };
}

/** Merge a booked route with the saved voyage so cargo fields are kept. */
export function mergeBookedVoyage(existing: AnyRow | null, route: AnyRow): AnyRow {
  return {
    ...(existing ?? {}),
    origin: existing?.origin || 'Hay Point, Australia',
    destination: existing?.destination || 'Paradip, India',
    vessel: `${route.vessel?.class} ${route.vessel?.dwt / 1000}k DWT`,
    transitDays: route.transit_days,
    feasibleChain: route.best_chain,
  };
}
