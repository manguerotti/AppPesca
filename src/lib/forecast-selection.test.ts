import { describe, expect, it } from 'vitest';
import type { ForecastHour } from '../types/fishing';
import {
  getForecastDayKeys,
  getForecastHoursForDay,
  getInitialForecastHour,
  getVisibleForecastHours,
} from './forecast-selection';

function hour(time: string): ForecastHour {
  return {
    time,
    temperature: 18,
    pressure: 1015,
    windSpeed: 12,
    windGusts: 20,
    windDirection: 250,
    precipitationProbability: 0,
    cloudCover: 10,
    waveHeight: 0.8,
    waveDirection: 260,
    wavePeriod: 8,
    swellHeight: 0.7,
    swellPeriod: 9,
    seaSurfaceTemp: 16,
    tideHeight: 2,
    tideState: 'rising',
  };
}

const forecast = [
  hour('2026-04-10T13:00'),
  hour('2026-04-10T14:00'),
  hour('2026-04-10T15:00'),
  hour('2026-04-11T00:00'),
  hour('2026-04-11T01:00'),
];

describe('forecast day selection', () => {
  it('lists each forecast date once in chronological order', () => {
    expect(getForecastDayKeys(forecast)).toEqual(['2026-04-10', '2026-04-11']);
  });

  it('returns only hours belonging to the selected date', () => {
    expect(getForecastHoursForDay(forecast, '2026-04-11').map(({ time }) => time)).toEqual([
      '2026-04-11T00:00',
      '2026-04-11T01:00',
    ]);
  });

  it('selects the current forecast hour when it is available', () => {
    const selected = getInitialForecastHour(
      forecast,
      '2026-04-10',
      new Date(2026, 3, 10, 14, 35)
    );

    expect(selected?.time).toBe('2026-04-10T14:00');
  });

  it('falls forward to the next available hour when the current hour is missing', () => {
    const selected = getInitialForecastHour(
      [forecast[0], forecast[2]],
      '2026-04-10',
      new Date(2026, 3, 10, 14, 35)
    );

    expect(selected?.time).toBe('2026-04-10T15:00');
  });

  it('starts another selected day at its first available hour', () => {
    const selected = getInitialForecastHour(
      forecast,
      '2026-04-11',
      new Date(2026, 3, 10, 14, 35)
    );

    expect(selected?.time).toBe('2026-04-11T00:00');
  });

  it('advances to the next forecast day when today has no future hours', () => {
    const selected = getInitialForecastHour(
      [hour('2026-04-10T13:00'), hour('2026-04-10T14:00'), hour('2026-04-11T00:00')],
      '2026-04-10',
      new Date(2026, 3, 10, 15, 35)
    );

    expect(selected?.time).toBe('2026-04-11T00:00');
  });

  it('shows one hour before today’s current hour and the remaining hours', () => {
    const selected = getVisibleForecastHours(
      forecast,
      '2026-04-10',
      new Date(2026, 3, 10, 14, 35)
    );

    expect(selected.map(({ time }) => time)).toEqual([
      '2026-04-10T13:00',
      '2026-04-10T14:00',
      '2026-04-10T15:00',
    ]);
  });

  it('keeps every hour when a future day is selected', () => {
    const selected = getVisibleForecastHours(
      forecast,
      '2026-04-11',
      new Date(2026, 3, 10, 14, 35)
    );

    expect(selected.map(({ time }) => time)).toEqual([
      '2026-04-11T00:00',
      '2026-04-11T01:00',
    ]);
  });
});
