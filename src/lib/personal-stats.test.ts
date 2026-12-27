import { describe, expect, it } from 'vitest';
import type { CatchLog, Spot } from '../types/fishing';
import { calculatePersonalStats } from './personal-stats';

const spots: Spot[] = [
  { id: 'samil', name: 'Samil', lat: 42.2, lon: -8.7, type: 'beach', facingAngle: 270 },
  { id: 'canido', name: 'Canido', lat: 42.2, lon: -8.8, type: 'rock', facingAngle: 250 },
];

function catchLog(overrides: Partial<CatchLog>): CatchLog {
  return {
    id: crypto.randomUUID(),
    spotId: 'samil',
    author: 'Alberto',
    species: 'Lubina',
    weightKg: 1,
    baitOrLure: 'Minnow',
    caughtAt: '2026-04-11',
    createdAt: '2026-04-11T10:00:00.000Z',
    conditions: {
      tideState: 'rising', waveHeight: 0.8, wavePeriod: 9,
      windSpeed: 10, windDirection: 90, pressure: 1015,
      moonPhase: 0.5, moonIllumination: 1, moonPhaseName: 'Luna llena',
    },
    ...overrides,
  };
}

describe('calculatePersonalStats', () => {
  it('calculates totals, groups and biggest catch', () => {
    const stats = calculatePersonalStats([
      catchLog({ species: 'Lubina', weightKg: 1.5, caughtAt: '2026-04-11' }),
      catchLog({ species: 'Lubina', weightKg: 0.5, caughtAt: '2026-04-20', spotId: 'canido' }),
      catchLog({
        species: 'Choco', weightKg: 0.3, caughtAt: '2026-05-02',
        conditions: {
          tideState: 'falling', waveHeight: null, wavePeriod: null,
          windSpeed: 0, windDirection: 0, pressure: 0,
        },
      }),
    ], spots);

    expect(stats.totalCatches).toBe(3);
    expect(stats.totalWeightKg).toBeCloseTo(2.3);
    expect(stats.averageWeightKg).toBeCloseTo(2.3 / 3);
    expect(stats.biggestCatch?.species).toBe('Lubina');
    expect(stats.bySpecies[0]).toEqual({ label: 'Lubina', count: 2, totalWeightKg: 2 });
    expect(stats.bySpot[0].label).toBe('Samil');
    expect(stats.byLure[0]).toEqual({ label: 'Minnow', count: 3, totalWeightKg: 2.3 });
    expect(stats.byMonth.map((group) => group.label)).toEqual(['2026-04', '2026-05']);
    expect(stats.byTideState[0].label).toBe('Subiendo');
    expect(stats.byMoonPhase[0].label).toBe('Luna llena');
    expect(stats.activeMonths).toBe(2);
    expect(stats.lastCatchDate).toBe('2026-05-02');
  });

  it('handles empty and incomplete catches', () => {
    expect(calculatePersonalStats([], spots).totalCatches).toBe(0);
    const stats = calculatePersonalStats([
      catchLog({ weightKg: undefined, spotId: 'deleted' }),
    ], spots);
    expect(stats.averageWeightKg).toBeNull();
    expect(stats.biggestCatch).toBeNull();
    expect(stats.bySpot[0].label).toBe('Spot eliminado');
  });
});
