import { beforeEach, describe, expect, it, vi } from 'vitest';

const sunCalcMocks = vi.hoisted(() => ({
  getTimes: vi.fn(),
  getMoonIllumination: vi.fn(),
  getMoonTimes: vi.fn(),
}));

vi.mock('suncalc', () => ({
  getTimes: sunCalcMocks.getTimes,
  getMoonIllumination: sunCalcMocks.getMoonIllumination,
  getMoonTimes: sunCalcMocks.getMoonTimes,
}));

import { getMoonPhaseName, getMoonPhaseScore, getSolunarData } from './solunar';

const sunrise = new Date('2026-04-11T05:30:00.000Z');
const sunset = new Date('2026-04-11T18:45:00.000Z');

describe('getMoonPhaseName', () => {
  it.each([
    [0, 'Luna nueva'],
    [0.059, 'Luna nueva'],
    [0.06, 'Cuarto creciente'],
    [0.24, 'Cuarto creciente'],
    [0.25, 'Cuarto creciente'],
    [0.3, 'Cuarto creciente'],
    [0.31, 'Gibosa creciente'],
    [0.43, 'Gibosa creciente'],
    [0.44, 'Luna llena'],
    [0.5, 'Luna llena'],
    [0.55, 'Luna llena'],
    [0.56, 'Gibosa menguante'],
    [0.68, 'Gibosa menguante'],
    [0.69, 'Cuarto menguante'],
    [0.8, 'Cuarto menguante'],
    [0.81, 'Menguante'],
    [0.93, 'Menguante'],
    [0.94, 'Luna nueva'],
    [0.99, 'Luna nueva'],
  ] as const)('names phase %s as %s', (phase, expected) => {
    expect(getMoonPhaseName(phase)).toBe(expected);
  });
});

describe('getSolunarData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sunCalcMocks.getTimes.mockReturnValue({ sunrise, sunset });
    sunCalcMocks.getMoonIllumination.mockReturnValue({ phase: 0.5, fraction: 1, angle: 0 });
    sunCalcMocks.getMoonTimes.mockReturnValue({
      rise: new Date('2026-04-11T17:00:00.000Z'),
      set: new Date('2026-04-11T05:00:00.000Z'),
    });
  });

  it('returns sunrise, sunset, moon phase and golden-hour major periods', () => {
    const date = new Date('2026-04-11T12:00:00.000Z');
    const result = getSolunarData(date, 42.23, -8.71);

    expect(sunCalcMocks.getTimes).toHaveBeenCalledWith(date, 42.23, -8.71);
    expect(sunCalcMocks.getMoonIllumination).toHaveBeenCalledWith(date);
    expect(result.sunrise).toBe(sunrise);
    expect(result.sunset).toBe(sunset);
    expect(result.moonPhase).toBe(0.5);
    expect(result.moonPhaseName).toBe('Luna llena');
    expect(result.moonIllumination).toBe(1);
    expect(result.moonrise).toEqual(new Date('2026-04-11T17:00:00.000Z'));
    expect(result.moonset).toEqual(new Date('2026-04-11T05:00:00.000Z'));
    expect(result.majorPeriods).toEqual([
      {
        start: new Date('2026-04-11T05:00:00.000Z'),
        end: new Date('2026-04-11T07:00:00.000Z'),
      },
      {
        start: new Date('2026-04-11T17:45:00.000Z'),
        end: new Date('2026-04-11T19:45:00.000Z'),
      },
    ]);
  });

  it('omits the sunrise period when SunCalc has no sunrise', () => {
    sunCalcMocks.getTimes.mockReturnValue({ sunrise: null, sunset });

    const result = getSolunarData(new Date('2026-12-21T12:00:00.000Z'), 80, 0);

    expect(result.sunrise).toBeNull();
    expect(result.majorPeriods).toEqual([
      {
        start: new Date('2026-04-11T17:45:00.000Z'),
        end: new Date('2026-04-11T19:45:00.000Z'),
      },
    ]);
  });

  it('omits the sunset period when SunCalc has no sunset', () => {
    sunCalcMocks.getTimes.mockReturnValue({ sunrise, sunset: null });

    const result = getSolunarData(new Date('2026-06-21T12:00:00.000Z'), 80, 0);

    expect(result.sunset).toBeNull();
    expect(result.majorPeriods).toEqual([
      {
        start: new Date('2026-04-11T05:00:00.000Z'),
        end: new Date('2026-04-11T07:00:00.000Z'),
      },
    ]);
  });

  it('returns no major periods during polar day or night', () => {
    sunCalcMocks.getTimes.mockReturnValue({ sunrise: null, sunset: null });
    sunCalcMocks.getMoonIllumination.mockReturnValue({ phase: 0, fraction: 0, angle: 0 });

    const result = getSolunarData(new Date('2026-12-21T12:00:00.000Z'), 85, 0);

    expect(result.majorPeriods).toEqual([]);
    expect(result.moonPhaseName).toBe('Luna nueva');
  });
});


describe('getMoonPhaseScore', () => {
  it('is capped at two points and lowest at quarters', () => {
    expect(getMoonPhaseScore(0)).toBe(2);
    expect(getMoonPhaseScore(0.5)).toBe(2);
    expect(getMoonPhaseScore(0.25)).toBeCloseTo(0);
    expect(getMoonPhaseScore(0.75)).toBeCloseTo(0);
  });
});
