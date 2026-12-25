import { describe, expect, it } from 'vitest';
import { mergeCatchEdit } from './catch-edit';
import type { CatchLog } from '../types/fishing';

const original: CatchLog = {
  id: '7b6a9f2d-5e14-4c0d-a3e8-2b12dcf6b91a',
  spotId: '4e8312cf-5fbb-4bc3-9fb2-5bd31fd9a42d',
  author: 'Alberto',
  species: 'Lubina',
  photoUrl: '4e8312cf-5fbb-4bc3-9fb2-5bd31fd9a42d/7b6a9f2d.jpg',
  baitOrLure: 'Minnow',
  caughtAt: '2026-12-23',
  createdAt: '2026-12-23T10:30:00.000Z',
  conditions: { tideState: null, waveHeight: null, wavePeriod: null, windSpeed: 0, windDirection: 0, pressure: 0 },
};

describe('edición de captura', () => {
  it('conserva identidad y fecha de registro al editar', () => {
    const edited = mergeCatchEdit(original, { species: 'Sargo', caughtAt: '2026-12-22' });

    expect(edited.id).toBe(original.id);
    expect(edited.createdAt).toBe(original.createdAt);
    expect(edited.species).toBe('Sargo');
    expect(edited.caughtAt).toBe('2026-12-22');
    expect(edited.photoUrl).toBe(original.photoUrl);
  });
});
