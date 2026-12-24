import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchTides, fetchTidesRange } from './tides';

const tideData = {
  stationName: 'Vigo',
  events: [],
  hourly: [],
  isFallback: false,
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('fetchTidesRange', () => {
  it('requests the full three-day range with one client request', async () => {
    vi.stubEnv('VITE_TIDES_API_URL', '/api/tides');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(tideData), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchTidesRange(42.23, -8.71, '2026-04-11');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/tides?lat=42.23&lon=-8.71&startDate=2026-04-11&days=3',
      { signal: undefined }
    );
    expect(result).toEqual(tideData);
  });

  it('returns a 72-hour fallback when the range endpoint is unavailable', async () => {
    vi.stubEnv('VITE_TIDES_API_URL', '');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const result = await fetchTidesRange(42.23, -8.71, '2026-04-11');

    expect(result.hourly).toHaveLength(72);
    expect(result.hourly[0].time).toBe('2026-04-11T00:00');
    expect(result.hourly.at(-1)?.time).toBe('2026-04-13T23:00');
    warn.mockRestore();
  });
});

describe('fetchTides', () => {
  it('requests the selected date without converting it through UTC', async () => {
    vi.stubEnv('VITE_TIDES_API_URL', '/api/tides');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(tideData), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchTides(42.23, -8.71, '2026-04-11');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/tides?lat=42.23&lon=-8.71&date=2026-04-11',
      { signal: undefined }
    );
    expect(result).toEqual(tideData);
  });
});
