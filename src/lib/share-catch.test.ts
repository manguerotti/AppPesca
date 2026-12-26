import { describe, expect, it } from 'vitest';
import type { CatchLog } from '../types/fishing';
import { buildShareCatchData } from './share-catch';

const item: CatchLog = {
  id: 'catch-1', spotId: 'secret', author: 'Alberto', species: 'Lubina',
  weightKg: 1.5, lengthCm: 52, baitOrLure: 'Minnow', caughtAt: '2026-04-11',
  createdAt: '2026-04-11T10:00:00.000Z',
  conditions: { tideState: 'rising', waveHeight: 0.8, wavePeriod: 9, windSpeed: 10, windDirection: 90, pressure: 1015 },
};

describe('buildShareCatchData', () => {
  it('hides the spot by default', () => {
    const data = buildShareCatchData(item, 'Spot secreto', false);
    expect(data.spotLabel).toBeNull();
    expect(data.weightLabel).toBe('1,5 kg');
    expect(data.lengthLabel).toBe('52 cm');
  });

  it('includes the spot only when requested', () => {
    expect(buildShareCatchData(item, 'Samil', true).spotLabel).toBe('Samil');
  });
});
