export type RankingTab = 'catches' | 'totalWeight' | 'biggestCatch';

export interface RankingEntry {
  userId: string;
  displayName: string;
  catchCount: number;
  totalWeightKg: number;
  biggestWeightKg: number | null;
  biggestSpecies: string | null;
  avatarPath?: string | null;
}

export interface RankingRow {
  user_id: string;
  display_name: string | null;
  catch_count: number | string;
  total_weight_kg: number | string | null;
  biggest_weight_kg: number | string | null;
  biggest_species: string | null;
  avatar_path?: string | null;
}

export function rankingRowToEntry(row: RankingRow): RankingEntry {
  return {
    userId: row.user_id,
    displayName: row.display_name?.trim() || 'Anónimo',
    catchCount: Number(row.catch_count) || 0,
    totalWeightKg: Number(row.total_weight_kg) || 0,
    biggestWeightKg: row.biggest_weight_kg === null ? null : Number(row.biggest_weight_kg),
    biggestSpecies: row.biggest_species,
    avatarPath: row.avatar_path ?? null,
  };
}

function compareNames(a: RankingEntry, b: RankingEntry): number {
  return a.displayName.localeCompare(b.displayName, 'es') || a.userId.localeCompare(b.userId);
}

export function sortRanking(entries: RankingEntry[], tab: RankingTab): RankingEntry[] {
  return [...entries].sort((a, b) => {
    if (tab === 'catches') {
      return b.catchCount - a.catchCount || b.totalWeightKg - a.totalWeightKg || compareNames(a, b);
    }
    if (tab === 'totalWeight') {
      return b.totalWeightKg - a.totalWeightKg || b.catchCount - a.catchCount || compareNames(a, b);
    }
    return (
      (b.biggestWeightKg ?? -1) - (a.biggestWeightKg ?? -1) ||
      b.totalWeightKg - a.totalWeightKg ||
      compareNames(a, b)
    );
  });
}

export function formatWeight(weightKg: number | null): string {
  if (weightKg === null) return 'Sin peso';
  return `${weightKg.toLocaleString('es-ES', { maximumFractionDigits: 2 })} kg`;
}
