import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { backendFetchCached, clearBackendCache } from '@/frontend/hooks/backendCache';

function okResponse(data: any) {
  return { ok: true, status: 200, json: async () => data } as any;
}

describe('backendFetchCached', () => {
  beforeEach(() => {
    clearBackendCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('does one request for two identical calls that run at the same time', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ ports: [] }));
    vi.stubGlobal('fetch', fetchMock);
    const init = { method: 'POST', body: JSON.stringify({ a: 1 }) };

    const [first, second] = await Promise.all([
      backendFetchCached('/api/optimize', init),
      backendFetchCached('/api/optimize', init),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);
  });

  it('serves a second call from the cache within the time limit', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ ok: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await backendFetchCached('/api/ports');
    await backendFetchCached('/api/ports');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('uses different cache entries for different request bodies', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ ok: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await backendFetchCached('/api/optimize', { method: 'POST', body: '{"destination":"Paradip"}' });
    await backendFetchCached('/api/optimize', { method: 'POST', body: '{"destination":"Dhamra"}' });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('requests again after the cache time limit passes', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T10:00:00Z'));
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ ok: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await backendFetchCached('/api/ports', undefined, 1000);
    await backendFetchCached('/api/ports', undefined, 1000);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date('2026-12-23T10:00:02Z'));
    await backendFetchCached('/api/ports', undefined, 1000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not cache a failed request', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce(okResponse({ ok: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(backendFetchCached('/api/ports')).rejects.toThrow('timeout');
    await expect(backendFetchCached('/api/ports')).resolves.toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
