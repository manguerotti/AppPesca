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
});
