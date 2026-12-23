import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchTides } from './tides';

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
