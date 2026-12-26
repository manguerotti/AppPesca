import { describe, expect, it } from 'vitest';
import type { ForecastHour, Spot } from '../types/fishing';
import { calculateFishingScore, getPressureTrend, getWindRelation } from './scoring';
import type { SolunarDay } from './solunar';

const beach: Spot = {
  id: 'samil', name: 'Samil', lat: 42.2098, lon: -8.7785, type: 'beach', facingAngle: 270,
  optimalTide: 'rising',
};

function hour(overrides: Partial<ForecastHour> = {}): ForecastHour {
  return {
    time: '2026-04-11T07:00', temperature: 18, pressure: 1015, windSpeed: 10,
    windGusts: 14, windDirection: 90, precipitationProbability: 0, cloudCover: 10,
    waveHeight: 0.8, waveDirection: 270, wavePeriod: 9, swellHeight: 0.7,
    swellPeriod: 10, seaSurfaceTemp: 16, tideHeight: 2, tideState: 'rising',
    tideCoefficient: 90, ...overrides,
  };
}

const solunar: SolunarDay = {
  sunrise: new Date('2026-04-11T07:00:00'), sunset: new Date('2026-04-11T20:30:00'),
  moonrise: new Date('2026-04-11T19:00:00'), moonset: new Date('2026-04-11T06:00:00'),
  moonPhase: 0.5, moonIllumination: 1, moonPhaseName: 'Luna llena',
  majorPeriods: [{ start: new Date('2026-04-11T06:30:00'), end: new Date('2026-04-11T08:30:00') }],
};

describe('getWindRelation', () => {
  it.each([
    [270, 270, 'onshore'], [325, 270, 'onshore'], [326, 270, 'cross-shore'],
    [0, 270, 'cross-shore'], [35, 270, 'offshore'], [90, 270, 'offshore'],
  ] as const)('classifies %s at %s as %s', (wind, facing, expected) => {
    expect(getWindRelation(wind, facing)).toBe(expected);
  });
});

describe('getPressureTrend', () => {
  it.each([
    [1013.5, 1015, 'falling'], [1015, 1015, 'stable'],
    [1016.5, 1015, 'rising'], [1015, null, 'stable'],
  ] as const)('classifies %s vs %s as %s', (current, previous, expected) => {
    expect(getPressureTrend(current, previous)).toBe(expected);
  });
});

describe('calculateFishingScore', () => {
  it('uses five blocks and reserves Épica for excellent conditions', () => {
    const score = calculateFishingScore(beach, hour(), 1017, {
      solunar, selectedAt: new Date('2026-04-11T07:00:00'),
    });
    expect(score.total).toBeGreaterThanOrEqual(90);
    expect(score.label).toBe('Épica');
    expect(score.confidence).toBe(100);
    expect(score.breakdown.light).toBe(15);
    expect(score.breakdown.wind).toBeLessThanOrEqual(25);
    expect(score.breakdown.swell).toBeLessThanOrEqual(25);
  });

  it('changes continuously with small wind changes and penalizes gusts', () => {
    const calm = calculateFishingScore(beach, hour({ windSpeed: 12, windGusts: 14 }));
    const slightlyMore = calculateFishingScore(beach, hour({ windSpeed: 13, windGusts: 15 }));
    const gusty = calculateFishingScore(beach, hour({ windSpeed: 12, windGusts: 45 }));
    expect(Math.abs(calm.breakdown.wind - slightlyMore.breakdown.wind)).toBeLessThan(2);
    expect(gusty.breakdown.wind).toBeLessThan(calm.breakdown.wind);
  });

  it('does not give maximum wind points to every offshore wind up to 25 km/h', () => {
    const score = calculateFishingScore(beach, hour({ windSpeed: 25, windGusts: 32 }));
    expect(score.breakdown.wind).toBeLessThan(25);
  });

  it('caps dangerous rock and mixed conditions at 39', () => {
    const rock = calculateFishingScore(
      { ...beach, type: 'rock', maxSafeWaveHeight: 1.4 }, hour({ waveHeight: 1.4 }), 1017,
      { solunar, selectedAt: new Date('2026-04-11T07:00:00') }
    );
    const mixed = calculateFishingScore(
      { ...beach, type: 'mixed', maxSafeWaveHeight: 2.5 }, hour({ waveHeight: 2.5 })
    );
    expect(rock.total).toBeLessThanOrEqual(39);
    expect(mixed.total).toBeLessThanOrEqual(39);
    expect(rock.safetyWarning).toContain('limitado a 39');
  });

  it('caps rock with rising tide from 80% of safe wave height at 59', () => {
    const score = calculateFishingScore(
      { ...beach, type: 'rock', maxSafeWaveHeight: 1.5 },
      hour({ waveHeight: 1.2, tideState: 'rising' }), 1017,
      { solunar, selectedAt: new Date('2026-04-11T07:00:00') }
    );
    expect(score.total).toBeLessThanOrEqual(59);
    expect(score.safetyWarning).toContain('limitado a 59');
  });

  it('respects optimal tide and tide coefficient', () => {
    const optimal = calculateFishingScore(beach, hour({ tideState: 'rising', tideCoefficient: 100 }));
    const notOptimal = calculateFishingScore(beach, hour({ tideState: 'falling', tideCoefficient: 40 }));
    expect(optimal.breakdown.tide).toBeGreaterThan(notOptimal.breakdown.tide);
  });

  it('does not reward falling pressure at maximum during a storm', () => {
    const calmFall = calculateFishingScore(beach, hour({ windGusts: 15, precipitationProbability: 0 }), 1017);
    const stormFall = calculateFishingScore(beach, hour({ windGusts: 60, precipitationProbability: 90 }), 1017);
    expect(stormFall.breakdown.pressure).toBeLessThan(calmFall.breakdown.pressure);
    expect(stormFall.breakdown.pressure).toBeLessThan(15);
  });

  it('scores sunrise above midday and caps moon contribution inside light', () => {
    const sunrise = calculateFishingScore(beach, hour(), 1015, {
      solunar, selectedAt: new Date('2026-04-11T07:00:00'),
    });
    const midday = calculateFishingScore(beach, hour({ time: '2026-04-11T14:00' }), 1015, {
      solunar, selectedAt: new Date('2026-04-11T14:00:00'),
    });
    expect(sunrise.breakdown.light).toBeGreaterThan(midday.breakdown.light);
    expect(sunrise.breakdown.light).toBeLessThanOrEqual(15);
  });

  it('renormalizes and lowers confidence when marine or tide data is missing', () => {
    const score = calculateFishingScore(beach, hour({ waveHeight: null, tideState: null }));
    expect(score.confidence).toBe(40);
    expect(score.breakdown.swell).toBe(0);
    expect(score.breakdown.tide).toBe(0);
    expect(score.reasons.join(' ')).toContain('confianza reducida');
  });

  it('uses wave period and direction as part of sea quality', () => {
    const clean = calculateFishingScore(beach, hour({ swellPeriod: 12, waveDirection: 270 }));
    const messy = calculateFishingScore(beach, hour({ swellPeriod: 4, waveDirection: 90 }));
    expect(clean.breakdown.swell).toBeGreaterThan(messy.breakdown.swell);
  });
});
