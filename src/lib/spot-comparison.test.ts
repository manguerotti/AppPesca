import { describe, expect, it } from 'vitest';
import type { Spot } from '../types/fishing';
import { compareSpots, type SpotForecastData } from './spot-comparison';

const spots: Spot[] = [
  { id: 'safe', name: 'Seguro', lat: 42.2, lon: -8.7, type: 'beach', facingAngle: 270, optimalTide: 'rising' },
  { id: 'rock', name: 'Roca peligrosa', lat: 42.2, lon: -8.8, type: 'rock', facingAngle: 270, maxSafeWaveHeight: 1 },
];

function data(spot: Spot, waveHeight: number): SpotForecastData {
  return {
    spot,
    weather: Array.from({ length: 8 }, (_, hour) => ({
      time: `2026-04-11T${String(hour).padStart(2, '0')}:00`,
      temperature: 18, pressure: 1015, windSpeed: 10, windGusts: 14,
      windDirection: 90, precipitationProbability: 0, cloudCover: 10,
    })),
    marine: [{
      time: '2026-04-11T07:00', waveHeight, waveDirection: 270, wavePeriod: 10,
      swellHeight: waveHeight, swellPeriod: 10, seaSurfaceTemp: 16,
    }],
    tides: {
      stationName: 'Vigo', isFallback: false,
      events: [{ time: '2026-04-11T08:00', type: 'high', height: 3, coefficient: 90 }],
      hourly: [{ time: '2026-04-11T07:00', height: 2, state: 'rising' }],
    },
  };
}

describe('compareSpots', () => {
  it('orders safe spots before safety-capped spots', () => {
    const result = compareSpots([data(spots[1], 1.2), data(spots[0], 0.8)], '2026-04-11T07:00');
    expect(result.map((item) => item.spot.name)).toEqual(['Seguro', 'Roca peligrosa']);
    expect(result[1].score.total).toBeLessThanOrEqual(39);
    expect(result[0].hour.tideCoefficient).toBe(90);
  });

  it('skips spots without forecast for the selected hour', () => {
    expect(compareSpots([data(spots[0], 0.8)], '2026-04-12T07:00')).toEqual([]);
  });
});
