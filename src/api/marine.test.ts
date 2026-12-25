import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchMarineForecast } from './marine';

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchMarineForecast', () => {
  it('maps marine fields, preserves nulls and sends the expected query and abort signal', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        hourly: {
          time: ['2026-04-11T10:00', '2026-04-11T11:00'],
          wave_height: [0.8, null],
          wave_direction: [260, null],
          wave_period: [8, null],
          swell_wave_height: [0.7, null],
          swell_wave_period: [9, null],
          sea_surface_temperature: [16.2, null],
        },
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();

    const result = await fetchMarineForecast(42.23, -8.71, 4, controller.signal);

    expect(result).toEqual([
      {
        time: '2026-04-11T10:00',
        waveHeight: 0.8,
        waveDirection: 260,
        wavePeriod: 8,
        swellHeight: 0.7,
        swellPeriod: 9,
        seaSurfaceTemp: 16.2,
      },
      {
        time: '2026-04-11T11:00',
        waveHeight: null,
        waveDirection: null,
        wavePeriod: null,
        swellHeight: null,
        swellPeriod: null,
        seaSurfaceTemp: null,
      },
    ]);

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe('https://marine-api.open-meteo.com/v1/marine');
    expect(parsed.searchParams.get('latitude')).toBe('42.23');
    expect(parsed.searchParams.get('longitude')).toBe('-8.71');
    expect(parsed.searchParams.get('forecast_days')).toBe('4');
    expect(parsed.searchParams.get('timezone')).toBe('auto');
    expect(parsed.searchParams.get('hourly')).toContain('swell_wave_period');
    expect(options).toEqual({ signal: controller.signal });
  });

  it('returns null sea temperature when the model omits that series', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          hourly: {
            time: ['2026-04-11T10:00'],
            wave_height: [0.5],
            wave_direction: [240],
            wave_period: [7],
            swell_wave_height: [0.4],
            swell_wave_period: [8],
          },
        })
      )
    );

    await expect(fetchMarineForecast(42.23, -8.71)).resolves.toEqual([
      expect.objectContaining({ waveHeight: 0.5, seaSurfaceTemp: null }),
    ]);
  });

  it('returns an empty list for empty hourly data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          hourly: {
            time: [],
            wave_height: [],
            wave_direction: [],
            wave_period: [],
            swell_wave_height: [],
            swell_wave_period: [],
          },
        })
      )
    );

    await expect(fetchMarineForecast(42.23, -8.71)).resolves.toEqual([]);
  });

  it('throws a descriptive error for a non-success response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({}, { status: 429, statusText: 'Too Many Requests' }))
    );

    await expect(fetchMarineForecast(42.23, -8.71)).rejects.toThrow(
      'Open-Meteo Marine error: 429 Too Many Requests'
    );
  });

  it('propagates network and abort errors', async () => {
    const abortError = new DOMException('The operation was aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(fetchMarineForecast(42.23, -8.71)).rejects.toBe(abortError);
  });
});
