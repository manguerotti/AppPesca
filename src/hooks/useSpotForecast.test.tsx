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
});
