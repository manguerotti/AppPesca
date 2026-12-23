import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Spot } from '../types/fishing';

const apiMocks = vi.hoisted(() => ({
  fetchWeatherForecast: vi.fn(),
  fetchMarineForecast: vi.fn(),
  fetchTides: vi.fn(),
}));

vi.mock('../api/openMeteo', () => ({ fetchWeatherForecast: apiMocks.fetchWeatherForecast }));
vi.mock('../api/marine', () => ({ fetchMarineForecast: apiMocks.fetchMarineForecast }));
vi.mock('../api/tides', () => ({ fetchTides: apiMocks.fetchTides }));

import { useSpotForecast } from './useSpotForecast';

const spot: Spot = {
  id: 'samil',
  name: 'Samil',
  lat: 42.2098,
  lon: -8.7785,
  type: 'beach',
  facingAngle: 290,
};

const weather = [
  {
    time: '2026-04-11T10:00',
    temperature: 18,
    pressure: 1015,
    windSpeed: 12,
    windGusts: 20,
    windDirection: 250,
    precipitationProbability: 0,
    cloudCover: 10,
  },
  {
    time: '2026-04-12T10:00',
    temperature: 19,
    pressure: 1014,
    windSpeed: 10,
    windGusts: 18,
    windDirection: 240,
    precipitationProbability: 0,
    cloudCover: 5,
  },
];

const marine = weather.map(({ time }) => ({
  time,
  waveHeight: 0.8,
  waveDirection: 260,
  wavePeriod: 8,
  swellHeight: 0.7,
  swellPeriod: 9,
  seaSurfaceTemp: 16,
}));

describe('useSpotForecast', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.fetchWeatherForecast.mockResolvedValue(weather);
    apiMocks.fetchMarineForecast.mockResolvedValue(marine);
    apiMocks.fetchTides.mockImplementation(async (_lat, _lon, dateKey) => ({
      stationName: 'Vigo',
      events: [],
      hourly: [{
        time: `${dateKey}T10:00`,
        height: dateKey === '2026-04-11' ? 1.7 : 2.1,
        state: 'rising',
      }],
      isFallback: false,
    }));
  });

  it('loads tides for the chosen day and reloads only tides when that day changes', async () => {
    const { result, rerender } = renderHook(
      ({ dateKey }) => useSpotForecast(spot, dateKey),
      { initialProps: { dateKey: '2026-04-11' } }
    );

    await waitFor(() => expect(result.current.tidesLoading).toBe(false));
    expect(result.current.forecast.find(({ time }) => time === '2026-04-11T10:00')?.tideHeight).toBe(1.7);
    expect(result.current.forecast.find(({ time }) => time === '2026-04-12T10:00')?.tideHeight).toBeNull();

    rerender({ dateKey: '2026-04-12' });
    await waitFor(() => expect(result.current.tides?.hourly[0]?.height).toBe(2.1));

    expect(apiMocks.fetchWeatherForecast).toHaveBeenCalledTimes(1);
    expect(apiMocks.fetchMarineForecast).toHaveBeenCalledTimes(1);
    expect(apiMocks.fetchTides.mock.calls.map((call) => call[2])).toEqual([
      '2026-04-11',
      '2026-04-12',
    ]);
    expect(result.current.forecast.find(({ time }) => time === '2026-04-12T10:00')?.tideHeight).toBe(2.1);
  });

  it('does not call the APIs without a spot or selected date and clears previous data', async () => {
    const { result, rerender } = renderHook(
      ({ activeSpot, dateKey }: { activeSpot: Spot | undefined; dateKey: string }) =>
        useSpotForecast(activeSpot, dateKey),
      { initialProps: { activeSpot: spot, dateKey: '2026-04-11' } as { activeSpot: Spot | undefined; dateKey: string } }
    );
    await waitFor(() => expect(result.current.forecast).toHaveLength(2));

    rerender({ activeSpot: undefined, dateKey: '' });

    await waitFor(() => expect(result.current.forecast).toEqual([]));
    expect(result.current.tides).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.tidesLoading).toBe(false);
    expect(apiMocks.fetchWeatherForecast).toHaveBeenCalledTimes(1);
    expect(apiMocks.fetchMarineForecast).toHaveBeenCalledTimes(1);
    expect(apiMocks.fetchTides).toHaveBeenCalledTimes(1);
  });

  it('exposes loading states and fills missing marine and tide values with null', async () => {
    let resolveWeather!: (value: typeof weather) => void;
    let resolveMarine!: (value: typeof marine) => void;
    let resolveTides!: (value: unknown) => void;
    apiMocks.fetchWeatherForecast.mockReturnValue(
      new Promise((resolve) => { resolveWeather = resolve; })
    );
    apiMocks.fetchMarineForecast.mockReturnValue(
      new Promise((resolve) => { resolveMarine = resolve; })
    );
    apiMocks.fetchTides.mockReturnValue(
      new Promise((resolve) => { resolveTides = resolve; })
    );

    const { result } = renderHook(() => useSpotForecast(spot, '2026-04-11'));

    await waitFor(() => expect(result.current.loading).toBe(true));
    expect(result.current.tidesLoading).toBe(true);
    expect(result.current.forecast).toEqual([]);
    expect(result.current.error).toBeNull();

    resolveWeather(weather);
    resolveMarine([marine[0]]);
    resolveTides({
      stationName: 'Vigo',
      events: [],
      hourly: [{ time: '2026-04-11T10:00', height: 1.7, state: 'rising' }],
      isFallback: false,
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.tidesLoading).toBe(false));
    expect(result.current.forecast[0]).toMatchObject({ waveHeight: 0.8, tideHeight: 1.7 });
    expect(result.current.forecast[1]).toMatchObject({
      waveHeight: null,
      waveDirection: null,
      wavePeriod: null,
      swellHeight: null,
      swellPeriod: null,
      seaSurfaceTemp: null,
      tideHeight: null,
      tideState: null,
    });
  });

  it('returns an empty forecast without an error when the APIs return no hours', async () => {
    apiMocks.fetchWeatherForecast.mockResolvedValue([]);
    apiMocks.fetchMarineForecast.mockResolvedValue([]);
    apiMocks.fetchTides.mockResolvedValue({
      stationName: 'Vigo',
      events: [],
      hourly: [],
      isFallback: false,
    });

    const { result } = renderHook(() => useSpotForecast(spot, '2026-04-11'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.tidesLoading).toBe(false));
    expect(result.current.forecast).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('reports forecast errors and stops loading', async () => {
    apiMocks.fetchWeatherForecast.mockRejectedValue(new Error('Open-Meteo Weather error: 503'));

    const { result } = renderHook(() => useSpotForecast(spot, '2026-04-11'));

    await waitFor(() => expect(result.current.error).toBe('Open-Meteo Weather error: 503'));
    expect(result.current.loading).toBe(false);
    expect(result.current.forecast).toEqual([]);
  });

  it('reports tide errors while keeping the weather and marine forecast', async () => {
    apiMocks.fetchTides.mockRejectedValue(new Error('Error al obtener mareas'));

    const { result } = renderHook(() => useSpotForecast(spot, '2026-04-11'));

    await waitFor(() => expect(result.current.error).toBe('Error al obtener mareas'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.tidesLoading).toBe(false);
    expect(result.current.tides).toBeNull();
    expect(result.current.forecast).toHaveLength(2);
    expect(result.current.forecast[0].tideHeight).toBeNull();
  });

  it('ignores abort errors from forecast and tide requests', async () => {
    const abortError = new DOMException('The operation was aborted', 'AbortError');
    apiMocks.fetchWeatherForecast.mockRejectedValue(abortError);
    apiMocks.fetchMarineForecast.mockRejectedValue(abortError);
    apiMocks.fetchTides.mockRejectedValue(abortError);

    const { result } = renderHook(() => useSpotForecast(spot, '2026-04-11'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.tidesLoading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.forecast).toEqual([]);
  });
});
