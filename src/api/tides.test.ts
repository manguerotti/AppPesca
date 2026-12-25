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

  it('processes a raw MeteoGalicia response returned by the proxy', async () => {
    vi.stubEnv('VITE_TIDES_API_URL', '/api/tides');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            mareas: [
              {
                data: '2026-04-11T00:00:00',
                idPorto: 3,
                idPortoRef: 3,
                latitude: 42.233334,
                lonxitude: -8.716667,
                nomePorto: 'Vigo',
                listaMareas: [
                  {
                    altura: 0.5,
                    data: '2026-04-11T00:00:00',
                    hora: '03:00',
                    idPorto: 3,
                    idTipoMarea: 0,
                    tipoMarea: 'Baixamar',
                  },
                  {
                    altura: 2.5,
                    data: '2026-04-11T00:00:00',
                    hora: '09:00',
                    idPorto: 3,
                    idTipoMarea: 1,
                    tipoMarea: 'Preamar',
                  },
                ],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    const result = await fetchTides(42.23, -8.71, '2026-04-11');

    expect(result.stationName).toBe('Vigo');
    expect(result.isFallback).toBe(false);
    expect(result.hourly).toHaveLength(24);
    expect(result.events.map(({ type }) => type)).toEqual(['low', 'high']);
  });

  it.each([
    ['a non-success proxy response', () => new Response('error', { status: 502, statusText: 'Bad Gateway' })],
    ['invalid JSON from the proxy', () => new Response('not-json', { status: 200 })],
  ])('uses the astronomical fallback after %s', async (_label, makeResponse) => {
    vi.stubEnv('VITE_TIDES_API_URL', '/api/tides');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeResponse()));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const result = await fetchTides(42.23, -8.71, '2026-04-11');

    expect(result.isFallback).toBe(true);
    expect(result.stationName).toContain('Fallback astronómico');
    expect(result.hourly).toHaveLength(48);
    expect(result.hourly[0].time).toBe('2026-04-11T00:00');
    expect(result.events.length).toBeGreaterThan(0);
    expect(result.events.every(({ coefficient }) => coefficient === 78)).toBe(true);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('uses the fallback when the proxy request fails', async () => {
    vi.stubEnv('VITE_TIDES_API_URL', '/api/tides');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network unavailable')));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const result = await fetchTides(42.23, -8.71, '2026-04-11');

    expect(result.isFallback).toBe(true);
    expect(result.hourly).toHaveLength(48);
    warn.mockRestore();
  });

  it('uses the fallback without fetching when no proxy URL is configured', async () => {
    vi.stubEnv('VITE_TIDES_API_URL', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const result = await fetchTides(42.23, -8.71, '2026-04-11');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.isFallback).toBe(true);
    expect(new Set(result.hourly.map(({ state }) => state))).toEqual(
      new Set(['rising', 'falling', 'slack'])
    );
    warn.mockRestore();
  });

  it('rethrows abort errors instead of returning fallback tides', async () => {
    vi.stubEnv('VITE_TIDES_API_URL', '/api/tides');
    const abortError = new DOMException('The operation was aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(fetchTides(42.23, -8.71, '2026-04-11')).rejects.toBe(abortError);
  });
});
