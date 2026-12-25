import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Spot } from '../types/fishing';

const apiMocks = vi.hoisted(() => ({
  fetchWeatherForecast: vi.fn(),
  fetchMarineForecast: vi.fn(),
  fetchTidesRange: vi.fn(),
}));

vi.mock('../api/openMeteo', () => ({ fetchWeatherForecast: apiMocks.fetchWeatherForecast }));
vi.mock('../api/marine', () => ({ fetchMarineForecast: apiMocks.fetchMarineForecast }));
vi.mock('../api/tides', () => ({ fetchTidesRange: apiMocks.fetchTidesRange }));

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
    apiMocks.fetchTidesRange.mockResolvedValue({
      stationName: 'Vigo',
      events: [],
      hourly: [
        { time: '2026-04-11T10:00', height: 1.7, state: 'rising' },
        { time: '2026-04-12T10:00', height: 2.1, state: 'falling' },
      ],
      isFallback: false,
    });
  });

  it('loads the range once and maps tide heights across forecast days', async () => {
    const { result } = renderHook(() => useSpotForecast(spot));

    await waitFor(() => expect(apiMocks.fetchTidesRange).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.tidesLoading).toBe(false));

    expect(result.current.forecast.find(({ time }) => time === '2026-04-11T10:00')?.tideHeight).toBe(1.7);
    expect(result.current.forecast.find(({ time }) => time === '2026-04-12T10:00')?.tideHeight).toBe(2.1);
    expect(apiMocks.fetchWeatherForecast).toHaveBeenCalledTimes(1);
    expect(apiMocks.fetchMarineForecast).toHaveBeenCalledTimes(1);
  });

  it('clears tide data and exposes an error when the range request fails', async () => {
    apiMocks.fetchTidesRange.mockRejectedValue(new Error('range unavailable'));
    const { result } = renderHook(() => useSpotForecast(spot));

    await waitFor(() => expect(result.current.error).toBe('range unavailable'));

    expect(result.current.tides).toBeNull();
    expect(result.current.tidesLoading).toBe(false);
  });

  it('does not expose the previous spot tides after switching spots', async () => {
    const otherSpot = { ...spot, id: 'bouzas', lat: 42.2266, lon: -8.7582 };
    const { result, rerender } = renderHook(
      ({ activeSpot }) => useSpotForecast(activeSpot),
      { initialProps: { activeSpot: spot as Spot | undefined } }
    );

    await waitFor(() => expect(result.current.tides?.stationName).toBe('Vigo'));
    rerender({ activeSpot: otherSpot });

    expect(result.current.tides).toBeNull();
    await waitFor(() => expect(apiMocks.fetchTidesRange).toHaveBeenCalledTimes(2));
  });

  it('does not call the APIs without a spot and clears previous data', async () => {
    const { result, rerender } = renderHook(
      ({ activeSpot }: { activeSpot: Spot | undefined }) => useSpotForecast(activeSpot),
      { initialProps: { activeSpot: spot } as { activeSpot: Spot | undefined } }
    );
    await waitFor(() => expect(result.current.forecast).toHaveLength(2));

    rerender({ activeSpot: undefined });

    await waitFor(() => expect(result.current.forecast).toEqual([]));
    expect(result.current.tides).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.tidesLoading).toBe(false);
    expect(apiMocks.fetchWeatherForecast).toHaveBeenCalledTimes(1);
    expect(apiMocks.fetchMarineForecast).toHaveBeenCalledTimes(1);
    expect(apiMocks.fetchTidesRange).toHaveBeenCalledTimes(1);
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
    apiMocks.fetchTidesRange.mockReturnValue(
      new Promise((resolve) => { resolveTides = resolve; })
    );

    const { result } = renderHook(() => useSpotForecast(spot));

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
    apiMocks.fetchTidesRange.mockResolvedValue({
      stationName: 'Vigo',
      events: [],
      hourly: [],
      isFallback: false,
    });

    const { result } = renderHook(() => useSpotForecast(spot));

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.tidesLoading).toBe(false));
    expect(result.current.forecast).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('reports forecast errors and stops loading', async () => {
    apiMocks.fetchWeatherForecast.mockRejectedValue(new Error('Open-Meteo Weather error: 503'));

    const { result } = renderHook(() => useSpotForecast(spot));

    await waitFor(() => expect(result.current.error).toBe('Open-Meteo Weather error: 503'));
    expect(result.current.loading).toBe(false);
    expect(result.current.forecast).toEqual([]);
  });

  it('reports tide errors while keeping the weather and marine forecast', async () => {
    apiMocks.fetchTidesRange.mockRejectedValue(new Error('Error al obtener mareas'));

    const { result } = renderHook(() => useSpotForecast(spot));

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
    apiMocks.fetchTidesRange.mockRejectedValue(abortError);

    const { result } = renderHook(() => useSpotForecast(spot));

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.tidesLoading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.forecast).toEqual([]);
  });
});
