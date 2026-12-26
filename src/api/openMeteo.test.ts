import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchWeatherForecast } from './openMeteo';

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

describe('fetchWeatherForecast', () => {
  it('maps hourly Open-Meteo fields and sends the expected query and abort signal', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        hourly: {
          time: ['2026-04-11T10:00', '2026-04-11T11:00'],
          temperature_2m: [18.4, 19.1],
          apparent_temperature: [16.2, null],
          pressure_msl: [1015.2, 1014.8],
          wind_speed_10m: [12, 15],
          wind_gusts_10m: [20, 24],
          wind_direction_10m: [250, 260],
          precipitation_probability: [10, null],
          cloud_cover: [25, null],
        },
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();

    const result = await fetchWeatherForecast(42.23, -8.71, 5, controller.signal);

    expect(result).toEqual([
      {
        time: '2026-04-11T10:00',
        temperature: 18.4,
        apparentTemperature: 16.2,
        pressure: 1015.2,
        windSpeed: 12,
        windGusts: 20,
        windDirection: 250,
        precipitationProbability: 10,
        cloudCover: 25,
      },
      {
        time: '2026-04-11T11:00',
        temperature: 19.1,
        apparentTemperature: null,
        pressure: 1014.8,
        windSpeed: 15,
        windGusts: 24,
        windDirection: 260,
        precipitationProbability: 0,
        cloudCover: 0,
      },
    ]);

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(parsed.searchParams.get('latitude')).toBe('42.23');
    expect(parsed.searchParams.get('longitude')).toBe('-8.71');
    expect(parsed.searchParams.get('forecast_days')).toBe('5');
    expect(parsed.searchParams.get('wind_speed_unit')).toBe('kmh');
    expect(parsed.searchParams.get('timezone')).toBe('auto');
    expect(parsed.searchParams.get('hourly')).toContain('wind_gusts_10m');
    expect(parsed.searchParams.get('hourly')).toContain('apparent_temperature');
    expect(options).toEqual({ signal: controller.signal });
  });

  it('uses three forecast days by default and returns an empty list for empty hourly data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        hourly: {
          time: [],
          temperature_2m: [],
          pressure_msl: [],
          wind_speed_10m: [],
          wind_gusts_10m: [],
          wind_direction_10m: [],
          precipitation_probability: [],
          cloud_cover: [],
        },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchWeatherForecast(42.23, -8.71)).resolves.toEqual([]);
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get('forecast_days')).toBe('3');
  });

  it('throws a descriptive error for a non-success response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({}, { status: 503, statusText: 'Service Unavailable' }))
    );

    await expect(fetchWeatherForecast(42.23, -8.71)).rejects.toThrow(
      'Open-Meteo Weather error: 503 Service Unavailable'
    );
  });

  it('propagates network and abort errors', async () => {
    const abortError = new DOMException('The operation was aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(fetchWeatherForecast(42.23, -8.71)).rejects.toBe(abortError);
  });
});
