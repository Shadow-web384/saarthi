'use client';

import { backendFetch, BACKEND_TIMEOUT_MS } from './backendFetch';

/**
 * Small client cache for read-only dashboard requests.
 *
 * Several dashboard screens ask for the same data on every mount (for example
 * /ports or the default /optimize call). This keeps the last answer for a
 * short time and joins identical requests that are already running, so a page
 * visit does not repeat the same network call. User actions (Refresh, Analyze,
 * Run Scenario) still call backendFetch directly and always get fresh data.
 */

export const BACKEND_CACHE_TTL_MS = 60 * 1000;

type CacheEntry = { at: number; data: any };

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<any>>();

function cacheKey(url: string, init?: RequestInit) {
  const method = (init?.method || 'GET').toUpperCase();
  const body = typeof init?.body === 'string' ? init.body : '';
  return `${method} ${url} ${body}`;
}

export async function backendFetchCached(
  url: string,
  init?: RequestInit,
  ttlMs = BACKEND_CACHE_TTL_MS,
  timeoutMs = BACKEND_TIMEOUT_MS,
): Promise<any> {
  const key = cacheKey(url, init);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data;

  const pending = inflight.get(key);
  if (pending) return pending;

  const request = backendFetch(url, init, timeoutMs)
    .then((data) => {
      cache.set(key, { at: Date.now(), data });
      return data;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, request);
  return request;
}

export function clearBackendCache() {
  cache.clear();
  inflight.clear();
}
