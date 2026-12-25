import { describe, expect, it } from 'vitest';
import type { CatchLog, Spot } from '../types/fishing';
import {
  getNextSelectedSpotId,
  getSpotCatchCount,
  getSpotDeletionBlockMessage,
} from './spot-deletion';

const spots: Spot[] = [
  { id: 'spot-1', name: 'Samil', lat: 42.2, lon: -8.7, type: 'beach', facingAngle: 290 },
  { id: 'spot-2', name: 'Bouzas', lat: 42.22, lon: -8.75, type: 'pier', facingAngle: 330 },
];

function catchAt(spotId: string): CatchLog {
  return {
    id: crypto.randomUUID(),
    spotId,
    author: 'Alberto',
    species: 'Lubina',
    baitOrLure: 'Minnow',
    caughtAt: '2026-12-25',
    createdAt: '2026-12-25T12:00:00.000Z',
    conditions: {
      tideState: 'rising',
      waveHeight: 1,
      wavePeriod: 8,
      windSpeed: 10,
      windDirection: 270,
      pressure: 1015,
    },
  };
}

describe('spot deletion helpers', () => {
  it('counts only catches associated with the spot', () => {
    expect(getSpotCatchCount([catchAt('spot-1'), catchAt('spot-2'), catchAt('spot-1')], 'spot-1')).toBe(2);
  });

  it('selects another spot when deleting the active one', () => {
    expect(getNextSelectedSpotId(spots, 'spot-1', 'spot-1')).toBe('spot-2');
  });

  it('keeps the selection when deleting another spot', () => {
    expect(getNextSelectedSpotId(spots, 'spot-2', 'spot-1')).toBe('spot-1');
  });

  it('clears the selection when deleting the last spot', () => {
    expect(getNextSelectedSpotId([spots[0]], 'spot-1', 'spot-1')).toBe('');
  });

  it('explains how many catches block deletion', () => {
    expect(getSpotDeletionBlockMessage(1)).toContain('1 captura asociada');
    expect(getSpotDeletionBlockMessage(3)).toContain('3 capturas asociadas');
  });
});
