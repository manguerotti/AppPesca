import { describe, expect, it } from 'vitest';
import type { ForecastHour, Spot } from '../types/fishing';
import { calculateFishingScore, getPressureTrend, getWindRelation } from './scoring';

const beach: Spot = {
  id: 'samil',
  name: 'Samil',
  lat: 42.2098,
  lon: -8.7785,
  type: 'beach',
  facingAngle: 270,
};

function hour(overrides: Partial<ForecastHour> = {}): ForecastHour {
  return {
    time: '2026-04-11T10:00',
    temperature: 18,
    pressure: 1015,
    windSpeed: 10,
    windGusts: 16,
    windDirection: 90,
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
    ...overrides,
  };
}

describe('getWindRelation', () => {
  it.each([
    [270, 270, 'onshore'],
    [325, 270, 'onshore'],
    [326, 270, 'cross-shore'],
    [0, 270, 'cross-shore'],
    [34, 270, 'cross-shore'],
    [35, 270, 'offshore'],
    [90, 270, 'offshore'],
    [350, 10, 'onshore'],
    [190, 10, 'offshore'],
  ] as const)('classifies wind from %s° at a spot facing %s° as %s', (wind, facing, expected) => {
    expect(getWindRelation(wind, facing)).toBe(expected);
  });
});

describe('getPressureTrend', () => {
  it.each([
    [1013.5, 1015, 'falling'],
    [1013.6, 1015, 'stable'],
    [1015, 1015, 'stable'],
    [1016.4, 1015, 'stable'],
    [1016.5, 1015, 'rising'],
    [1015, null, 'stable'],
  ] as const)('classifies current pressure %s against previous %s as %s', (current, previous, expected) => {
    expect(getPressureTrend(current, previous)).toBe(expected);
  });
});

describe('calculateFishingScore', () => {
  it('awards the maximum score to ideal offshore, swell, pressure and tide conditions', () => {
    const score = calculateFishingScore(
      beach,
      hour({ windDirection: 90, windSpeed: 20, waveHeight: 0.8, swellPeriod: 10 }),
      1017
    );

    expect(score).toEqual({
      total: 100,
      label: 'Épica',
      windRelation: 'offshore',
      pressureTrend: 'falling',
      safetyWarning: null,
      breakdown: { wind: 30, swell: 30, pressure: 20, tide: 20 },
    });
  });

  it.each([
    ['onshore', 270, 12, 24],
    ['onshore', 270, 13, 18],
    ['onshore', 270, 19, 10],
    ['onshore', 270, 26, 4],
    ['cross-shore', 0, 12, 27],
    ['cross-shore', 0, 13, 22],
    ['cross-shore', 0, 21, 15],
    ['cross-shore', 0, 31, 8],
    ['offshore', 90, 25, 30],
    ['offshore', 90, 26, 22],
    ['offshore', 90, 36, 14],
  ] as const)('scores %s wind from %s° at %s km/h with %s points', (_relation, direction, speed, points) => {
    const score = calculateFishingScore(beach, hour({ windDirection: direction, windSpeed: speed }));

    expect(score.breakdown.wind).toBe(points);
  });

  it.each([
    ['beach', 0.4, 9, 19],
    ['beach', 0.5, 9, 27],
    ['beach', 1.2, 10, 30],
    ['beach', 1.8, 7, 14],
    ['beach', 1.9, 5, 0],
    ['rock', 0.3, 9, 18],
    ['rock', 0.4, 9, 27],
    ['rock', 1, 10, 30],
    ['rock', 1.5, 7, 10],
    ['rock', 1.6, 5, 0],
    ['pier', 0.8, 8, 27],
    ['mixed', 0.8, 6, 24],
  ] as const)('scores %s swell of %s m and %s s with %s points', (type, waveHeight, swellPeriod, points) => {
    const score = calculateFishingScore(
      { ...beach, type },
      hour({ waveHeight, swellPeriod })
    );

    expect(score.breakdown.swell).toBe(points);
  });

  it('falls back to wave period and then to eight seconds when swell period is missing', () => {
    expect(
      calculateFishingScore(beach, hour({ swellPeriod: null, wavePeriod: 10 })).breakdown.swell
    ).toBe(30);
    expect(
      calculateFishingScore(beach, hour({ swellPeriod: null, wavePeriod: null })).breakdown.swell
    ).toBe(27);
  });

  it('treats missing wave height as flat sea', () => {
    const score = calculateFishingScore(beach, hour({ waveHeight: null, swellPeriod: 7 }));

    expect(score.breakdown.swell).toBe(16);
    expect(score.safetyWarning).toBeNull();
  });

  it.each([
    [1013, 1015, 'falling', 20],
    [1015, 1015, 'stable', 16],
    [1017, 1015, 'rising', 10],
    [1015, null, 'stable', 16],
  ] as const)('scores pressure %s versus %s as %s with %s points', (pressure, previous, trend, points) => {
    const score = calculateFishingScore(beach, hour({ pressure }), previous);

    expect(score.pressureTrend).toBe(trend);
    expect(score.breakdown.pressure).toBe(points);
  });

  it.each([
    ['rising', 20],
    ['falling', 16],
    ['slack', 8],
    [null, 12],
  ] as const)('scores %s tide with %s points', (tideState, points) => {
    expect(calculateFishingScore(beach, hour({ tideState })).breakdown.tide).toBe(points);
  });

  it.each([
    [80, 'Épica'],
    [79, 'Buena'],
    [60, 'Buena'],
    [59, 'Regular'],
    [40, 'Regular'],
    [39, 'Mala'],
  ] as const)('labels a score of %s as %s', (total, label) => {
    // Combinaciones conocidas de los cuatro bloques para alcanzar cada frontera.
    const scenarios: Record<number, [Partial<ForecastHour>, number | null]> = {
      80: [{ windDirection: 270, windSpeed: 10, waveHeight: 0.8, swellPeriod: 7, tideState: 'falling' }, 1015],
      79: [{ windDirection: 270, windSpeed: 10, waveHeight: 0.8, swellPeriod: 9, tideState: null }, 1015],
      60: [{ windDirection: 270, windSpeed: 20, waveHeight: 1.5, swellPeriod: 7, tideState: 'rising' }, 1015],
      59: [{ windDirection: 0, windSpeed: 25, waveHeight: 0.4, swellPeriod: 5, tideState: 'falling' }, 1015],
      40: [{ windDirection: 270, windSpeed: 30, waveHeight: 1.9, swellPeriod: 7, tideState: 'falling' }, 1015],
      39: [{ windDirection: 270, windSpeed: 30, waveHeight: 1.9, swellPeriod: 9, tideState: 'slack', pressure: 1013 }, 1015],
    };
    const [overrides, previousPressure] = scenarios[total];
    const score = calculateFishingScore(beach, hour(overrides), previousPressure);

    expect(score.total).toBe(total);
    expect(score.label).toBe(label);
  });

  it('warns about dangerous swell on rock and mixed spots', () => {
    const rock = calculateFishingScore(
      { ...beach, type: 'rock', maxSafeWaveHeight: 1.4 },
      hour({ waveHeight: 1.4 })
    );
    const mixed = calculateFishingScore(
      { ...beach, type: 'mixed' },
      hour({ waveHeight: 2.5 })
    );

    expect(rock.safetyWarning).toBe('¡Precaución! Oleaje de 1.4m en roca.');
    expect(mixed.safetyWarning).toBe('¡Precaución! Oleaje de 2.5m en zona mixta.');
  });

  it('warns earlier on rock when the tide is rising', () => {
    const score = calculateFishingScore(
      { ...beach, type: 'rock', maxSafeWaveHeight: 1.5 },
      hour({ waveHeight: 1.2, tideState: 'rising' })
    );

    expect(score.safetyWarning).toBe('Ojo con la pleamar: marea subiendo con 1.2m de ola.');
  });

  it('does not warn on a beach or below the rock safety thresholds', () => {
    expect(calculateFishingScore(beach, hour({ waveHeight: 3 })).safetyWarning).toBeNull();
    expect(
      calculateFishingScore(
        { ...beach, type: 'rock', maxSafeWaveHeight: 1.5 },
        hour({ waveHeight: 1.1, tideState: 'rising' })
      ).safetyWarning
    ).toBeNull();
    expect(
      calculateFishingScore(
        { ...beach, type: 'rock', maxSafeWaveHeight: 1.5 },
        hour({ waveHeight: 1.3, tideState: 'falling' })
      ).safetyWarning
    ).toBeNull();
  });
});
