import { describe, expect, it } from 'vitest';
import { rankingRowToEntry, sortRanking, type RankingEntry } from './ranking';

const entries: RankingEntry[] = [
  {
    userId: 'user-1',
    displayName: 'Alberto',
    catchCount: 3,
    totalWeightKg: 2.5,
    biggestWeightKg: 1.2,
    biggestSpecies: 'Lubina',
  },
  {
    userId: 'user-2',
    displayName: 'Bea',
    catchCount: 5,
    totalWeightKg: 2,
    biggestWeightKg: 0.8,
    biggestSpecies: 'Dorada',
  },
  {
    userId: 'user-3',
    displayName: 'Carlos',
    catchCount: 2,
    totalWeightKg: 4,
    biggestWeightKg: 3,
    biggestSpecies: 'Sargo',
  },
];

describe('sortRanking', () => {
  it('sorts by catch count, total weight and biggest catch', () => {
    expect(sortRanking(entries, 'catches').map((entry) => entry.displayName)).toEqual([
      'Bea',
      'Alberto',
      'Carlos',
    ]);
    expect(sortRanking(entries, 'totalWeight').map((entry) => entry.displayName)).toEqual([
      'Carlos',
      'Alberto',
      'Bea',
    ]);
    expect(sortRanking(entries, 'biggestCatch').map((entry) => entry.displayName)).toEqual([
      'Carlos',
      'Alberto',
      'Bea',
    ]);
  });

  it('uses a stable name tie-breaker', () => {
    const tied = [
      { ...entries[0], userId: 'user-9', displayName: 'Zoe' },
      { ...entries[0], userId: 'user-8', displayName: 'Ana' },
    ];
    expect(sortRanking(tied, 'catches').map((entry) => entry.displayName)).toEqual(['Ana', 'Zoe']);
  });
});

describe('rankingRowToEntry', () => {
  it('converts Supabase numeric strings and missing names', () => {
    expect(
      rankingRowToEntry({
        user_id: 'user-1',
        display_name: null,
        catch_count: '4',
        total_weight_kg: '3.25',
        biggest_weight_kg: null,
        biggest_species: null,
      })
    ).toEqual({
      userId: 'user-1',
      displayName: 'Anónimo',
      catchCount: 4,
      totalWeightKg: 3.25,
      biggestWeightKg: null,
      biggestSpecies: null,
      avatarPath: null,
    });
  });
});
