import { describe, it, expect } from 'vitest';
import {
  normalizeContractRow,
  normalizePortRow,
  normalizePorts,
  mergeOriginPort,
  mergeDestinationPort,
  mergeBookedVoyage,
} from '@/frontend/lib/apiShapes';

describe('normalizeContractRow', () => {
  it('gives API rows the savings field the Operations screen reads', () => {
    const row = normalizeContractRow({ id: 'COA-1', saving: '11.8%' });
    expect(row.savings).toBe('11.8%');
    expect(row.saving).toBe('11.8%');
  });

  it('keeps the savings field when a mock row already has it', () => {
    const row = normalizeContractRow({ id: 1, savings: '5%' });
    expect(row.saving).toBe('5%');
    expect(row.savings).toBe('5%');
  });
});

describe('normalizePorts', () => {
  const defaults = [
    { name: 'Paradip, India', berth_available: 3, coords: '20.26°N, 86.65°E', facilities: ['Coal'], vessels: 'Panamax' },
    { name: 'Visakhapatnam, India', berth_available: 2, coords: '17.68°N, 83.21°E', facilities: ['Lighterage'], vessels: 'Supramax' },
  ];

  it('reads the ports array from either the list or the { ports } wrapper', () => {
    expect(normalizePorts({ ports: [{ name: 'Paradip', berths: 3 }] }, defaults)).toHaveLength(1);
    expect(normalizePorts([{ name: 'Paradip', berths: 3 }], defaults)).toHaveLength(1);
    expect(normalizePorts(null, defaults)).toEqual([]);
  });

  it('maps berths to berth_available and adds ", India" to the name', () => {
    const [port] = normalizePorts([{ name: 'Paradip', berths: 4, draft: 17.5 }], defaults);
    expect(port.name).toBe('Paradip, India');
    expect(port.berth_available).toBe(4);
    expect(port.draft).toBe(17.5);
  });

  it('keeps screen-only fields from the matching default row', () => {
    const [port] = normalizePorts([{ name: 'Paradip', berths: 4 }], defaults);
    expect(port.coords).toBe('20.26°N, 86.65°E');
    expect(port.facilities).toEqual(['Coal']);
    expect(port.vessels).toBe('Panamax');
  });

  it('matches the API name Vizag to the Visakhapatnam default row', () => {
    const [port] = normalizePorts([{ name: 'Vizag', berths: 2 }], defaults);
    expect(port.name).toBe('Vizag, India');
    expect(port.coords).toBe('17.68°N, 83.21°E');
  });

  it('uses a readable fallback for vessels missing in both rows', () => {
    const port = normalizePortRow({ name: 'Kolkata', berths: 2 }, []);
    expect(port.berth_available).toBe(2);
    expect(port.coords).toBe('');
    expect(port.vessels).toBe('—');
  });
});

describe('mergeOriginPort / mergeDestinationPort', () => {
  const ports = [{ name: 'Paradip', lat: 20.26, lon: 86.65 }];

  it('keeps origin coordinates when the API returns a plain name', () => {
    const next = mergeOriginPort({ name: 'Hay Point, Australia', coords: [-21.28, 149.3] }, 'Hay Point, Australia');
    expect(next).toEqual({ name: 'Hay Point, Australia', coords: [-21.28, 149.3] });
  });

  it('keeps destination coords and the ", India" suffix when the API returns a plain name', () => {
    const next = mergeDestinationPort({ name: 'Paradip, India', coords: [20.26, 86.65] }, 'Paradip', ports);
    expect(next.name).toBe('Paradip, India');
    expect(next.coords).toEqual([20.26, 86.65]);
  });

  it('leaves the destination alone when the API sends nothing', () => {
    const current = { name: 'Dhamra, India', coords: [20.77, 86.95] };
    expect(mergeDestinationPort(current, null, ports)).toBe(current);
  });
});

describe('mergeBookedVoyage', () => {
  it('keeps the saved cargo fields and updates the booked vessel and route', () => {
    const existing = {
      origin: 'Hay Point, Australia',
      destination: 'Paradip, India • 17.5m draft • Odisha',
      cargoType: 'Coking Coal',
      quantity: 75000,
      deadline: '2026-11-15',
    };
    const route = { vessel: { class: 'Panamax', dwt: 80000 }, transit_days: 13, best_chain: 'Direct • Paradip' };
    const next = mergeBookedVoyage(existing, route);
    expect(next.quantity).toBe(75000);
    expect(next.cargoType).toBe('Coking Coal');
    expect(next.deadline).toBe('2026-11-15');
    expect(next.destination).toBe(existing.destination);
    expect(next.vessel).toBe('Panamax 80k DWT');
  });

  it('uses the default voyage when nothing was saved', () => {
    const route = { vessel: { class: 'Capesize', dwt: 180000 }, transit_days: 12.5, best_chain: 'Lighterage via Vizag' };
    const next = mergeBookedVoyage(null, route);
    expect(next.origin).toBe('Hay Point, Australia');
    expect(next.destination).toBe('Paradip, India');
    expect(next.vessel).toBe('Capesize 180k DWT');
  });
});
