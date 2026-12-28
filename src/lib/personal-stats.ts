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
  byLure: StatGroup[];
  byTideState: StatGroup[];
  byMoonPhase: StatGroup[];
  byFishingScore: StatGroup[];
  byTideCoefficient: StatGroup[];
  byWind: StatGroup[];
  byWave: StatGroup[];
  byPressureTrend: StatGroup[];
  byLight: StatGroup[];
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
    byLure: groupBy(catches, (item) => { const lure = item.baitOrLure?.trim().replace(/\s+/g, ' '); return lure ? lure.charAt(0).toUpperCase() + lure.slice(1).toLowerCase() : 'Sin señuelo'; }).slice(0, 8),
    byTideState: groupBy(catches, (item) =>
      item.conditions?.tideState ? TIDE_LABELS[item.conditions.tideState] : null
    ),
    byMoonPhase: groupBy(catches, (item) => item.conditions?.moonPhaseName ?? null),
    byFishingScore: groupBy(catches, (item) => {
      const score = item.conditions?.fishingScore;
      if (score === null || score === undefined) return null;
      if (score >= 90) return '90-100 Épica';
      if (score >= 75) return '75-89 Muy buena';
      if (score >= 55) return '55-74 Buena';
      if (score >= 35) return '35-54 Regular';
      return '0-34 Mala';
    }),
    byTideCoefficient: groupBy(catches, (item) => {
      const coefficient = item.conditions?.tideCoefficient;
      if (coefficient === null || coefficient === undefined) return null;
      if (coefficient >= 90) return 'Coeficiente 90+';
      if (coefficient >= 70) return 'Coeficiente 70-89';
      if (coefficient >= 50) return 'Coeficiente 50-69';
      return 'Coeficiente <50';
    }),
    byWind: groupBy(catches, (item) => {
      if (!item.conditions || item.conditions.conditionsSource === 'moon-only') return null;
      const wind = item.conditions.windSpeed;
      if (wind < 10) return 'Viento <10 km/h';
      if (wind < 20) return 'Viento 10-19 km/h';
      if (wind < 30) return 'Viento 20-29 km/h';
      return 'Viento 30+ km/h';
    }),
    byWave: groupBy(catches, (item) => {
      const wave = item.conditions?.waveHeight;
      if (wave === null || wave === undefined) return null;
      if (wave < 0.5) return 'Ola <0,5 m';
      if (wave < 1) return 'Ola 0,5-0,9 m';
      if (wave < 1.5) return 'Ola 1-1,4 m';
      return 'Ola 1,5+ m';
    }),
    byPressureTrend: groupBy(catches, (item) => {
      const trend = item.conditions?.pressureTrend;
      return trend === 'falling' ? 'Presión bajando' : trend === 'rising' ? 'Presión subiendo' : trend === 'stable' ? 'Presión estable' : null;
    }),
    byLight: groupBy(catches, (item) => {
      const sunrise = item.conditions?.minutesToSunrise;
      const sunset = item.conditions?.minutesToSunset;
      if (sunrise === null || sunrise === undefined || sunset === null || sunset === undefined) return null;
      if (Math.abs(sunrise) <= 90) return 'Cerca del amanecer';
      if (Math.abs(sunset) <= 90) return 'Cerca del atardecer';
      return sunrise > 0 ? 'Antes del amanecer' : sunset > 0 ? 'Día' : 'Noche';
    }),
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
