'use client';

/**
 * Shared backend fetch with a hard timeout.
 * The dashboard renders its own (mock) data instantly; the real backend is a
 * background enhancement only. A dead/hanging backend must NEVER be able to
 * hold a page open, so every call aborts after `timeoutMs` and rejects —
 * callers silently keep their current data.
 */
export const BACKEND_TIMEOUT_MS = 2500;

export async function backendFetch(url: string, init?: RequestInit, timeoutMs = BACKEND_TIMEOUT_MS): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...init, signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}
