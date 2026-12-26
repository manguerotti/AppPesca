import type { CatchLog, Spot } from '../types/fishing';

export interface StatGroup {
  label: string;
  count: number;
  totalWeightKg: number;
}

export interface PersonalStats {
  totalCatches: number;
  totalWeightKg: number;
  averageWeightKg: number | null;
  biggestCatch: CatchLog | null;
  byMonth: StatGroup[];
  bySpecies: StatGroup[];
  bySpot: StatGroup[];
  byTideState: StatGroup[];
  byMoonPhase: StatGroup[];
  lastCatchDate: string | null;
  activeMonths: number;
}

function groupBy(
  catches: CatchLog[],
  getLabel: (item: CatchLog) => string | null
): StatGroup[] {
  const groups = new Map<string, StatGroup>();
  for (const item of catches) {
    const label = getLabel(item);
    if (!label) continue;
    const group = groups.get(label) ?? { label, count: 0, totalWeightKg: 0 };
    group.count += 1;
    group.totalWeightKg += item.weightKg ?? 0;
    groups.set(label, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.count - a.count || b.totalWeightKg - a.totalWeightKg || a.label.localeCompare(b.label, 'es')
  );
}

const TIDE_LABELS: Record<string, string> = {
  rising: 'Subiendo',
  falling: 'Bajando',
  slack: 'Parada',
};

export function calculatePersonalStats(catches: CatchLog[], spots: Spot[]): PersonalStats {
  const weighted = catches.filter((item) => item.weightKg !== undefined);
  const totalWeightKg = weighted.reduce((sum, item) => sum + (item.weightKg ?? 0), 0);
  const spotNames = new Map(spots.map((spot) => [spot.id, spot.name]));
  const byMonth = groupBy(catches, (item) => item.caughtAt?.slice(0, 7) || null)
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(-12);

  return {
    totalCatches: catches.length,
    totalWeightKg,
    averageWeightKg: weighted.length > 0 ? totalWeightKg / weighted.length : null,
    biggestCatch:
      weighted.length > 0
        ? [...weighted].sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0))[0]
        : null,
    byMonth,
    bySpecies: groupBy(catches, (item) => item.species?.trim() || null).slice(0, 8),
    bySpot: groupBy(catches, (item) => spotNames.get(item.spotId) ?? 'Spot eliminado').slice(0, 8),
    byTideState: groupBy(catches, (item) =>
      item.conditions?.tideState ? TIDE_LABELS[item.conditions.tideState] : null
    ),
    byMoonPhase: groupBy(catches, (item) => item.conditions?.moonPhaseName ?? null),
    lastCatchDate:
      catches.length > 0
        ? [...catches].sort((a, b) => b.caughtAt.localeCompare(a.caughtAt))[0].caughtAt
        : null,
    activeMonths: new Set(catches.map((item) => item.caughtAt?.slice(0, 7)).filter(Boolean)).size,
  };
}

export function formatKg(value: number | null): string {
  if (value === null) return '--';
  return `${value.toLocaleString('es-ES', { maximumFractionDigits: 2 })} kg`;
}

export function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return monthKey;
  return new Date(year, month - 1, 1).toLocaleDateString('es-ES', {
    month: 'short',
    year: '2-digit',
  });
}
