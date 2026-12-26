import { describe, expect, it } from 'vitest';
import type { Spot } from '../types/fishing';
import { buildCatchConditions, buildMoonOnlyConditions } from './catch-conditions';

const spot: Spot = {
  id: 'samil', name: 'Samil', lat: 42.2, lon: -8.7, type: 'beach',
  facingAngle: 270, optimalTide: 'rising',
};

describe('catch conditions', () => {
  it('builds full conditions and fishing score for the chosen spot/time', () => {
    const conditions = buildCatchConditions({
      spot,
      weather: Array.from({ length: 8 }, (_, hour) => ({
        time: `2026-04-11T${String(hour).padStart(2, '0')}:00`,
        temperature: 18, pressure: 1012, windSpeed: 10, windGusts: 15,
        windDirection: 90, precipitationProbability: 10, cloudCover: 20,
      })),
      marine: [{
        time: '2026-04-11T07:00', waveHeight: 0.8, waveDirection: 270,
        wavePeriod: 10, swellHeight: 0.8, swellPeriod: 10, seaSurfaceTemp: 16,
      }],
      tides: {
        stationName: 'Vigo', isFallback: false,
        events: [{ time: '2026-04-11T08:00', type: 'high', height: 3, coefficient: 92 }],
        hourly: [{ time: '2026-04-11T07:00', height: 2.4, state: 'rising' }],
      },
    }, new Date(2026, 3, 11, 7, 30));

    expect(conditions.conditionsSource).toBe('forecast');
    expect(conditions.tideCoefficient).toBe(92);
    expect(conditions.windGusts).toBe(15);
    expect(conditions.fishingScore).toBeGreaterThan(0);
    expect(conditions.fishingScoreBreakdown?.tide).toBeGreaterThan(0);
    expect(conditions.capturedAt).toBe(new Date(2026, 3, 11, 7, 30).toISOString());
  });

  it('keeps only calculable moon/light data for old catches', () => {
    const conditions = buildMoonOnlyConditions(spot, new Date(2020, 0, 1, 7, 0));
    expect(conditions.conditionsSource).toBe('moon-only');
    expect(conditions.waveHeight).toBeNull();
    expect(conditions.fishingScore).toBeNull();
    expect(conditions.moonPhaseName).toBeTruthy();
  });
});
