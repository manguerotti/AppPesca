import type { Spot, ForecastHour, FishingScore, WindRelation } from '../types/fishing';
import { getMoonPhaseScore, type SolunarDay } from './solunar';

export interface FishingScoreContext {
  solunar?: SolunarDay | null;
  selectedAt?: Date;
}

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const round1 = (value: number) => Math.round(value * 10) / 10;

function angleDiff(a: number, b: number): number {
  return Math.abs((((a - b + 180) % 360) + 360) % 360 - 180);
}

function curve(value: number, points: [number, number][]): number {
  if (value <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    const [x2, y2] = points[i];
    if (value <= x2) {
      const [x1, y1] = points[i - 1];
      return y1 + ((value - x1) / (x2 - x1)) * (y2 - y1);
    }
  }
  return points[points.length - 1][1];
}

export function getWindRelation(windDirection: number, facingAngle: number): WindRelation {
  const diff = angleDiff(windDirection, facingAngle);
  if (diff <= 55) return 'onshore';
  if (diff >= 125) return 'offshore';
  return 'cross-shore';
}

export function getPressureTrend(
  currentPressure: number,
  pastPressure: number | null
): FishingScore['pressureTrend'] {
  if (pastPressure === null) return 'stable';
  const delta = currentPressure - pastPressure;
  if (delta <= -1.5) return 'falling';
  if (delta >= 1.5) return 'rising';
  return 'stable';
}

export function calculateFishingScore(
  spot: Spot,
  current: ForecastHour,
  pressure6hAgo: number | null = null,
  context: FishingScoreContext = {}
): FishingScore {
  const windRelation = getWindRelation(current.windDirection, spot.facingAngle);
  const pressureTrend = getPressureTrend(current.pressure, pressure6hAgo);
  const reasons: string[] = [];

  // Viento: 25. Dirección continua, velocidad y rachas.
  const windDiff = angleDiff(current.windDirection, spot.facingAngle);
  const directionQuality = (1 - Math.cos((windDiff * Math.PI) / 180)) / 2;
  const gustExcess = Math.max(0, current.windGusts - current.windSpeed);
  const effectiveWind = current.windSpeed * (1.25 - 0.55 * directionQuality) + gustExcess * 0.35;
  const windRatio = clamp(
    curve(effectiveWind, [[0, 0.72], [6, 0.9], [12, 1], [20, 0.78], [30, 0.45], [45, 0.12]]) *
      (0.82 + directionQuality * 0.18)
  );
  const wind = 25 * windRatio;
  if (windRatio >= 0.85) reasons.push('Viento favorable para el pesquero');
  if (effectiveWind >= 28) reasons.push('Viento o rachas fuertes');

  // Mar: 25 = altura 15 + periodo 6 + dirección 4, renormalizado si falta algún dato.
  let swell: number | null = null;
  let swellAvailable = 0;
  if (current.waveHeight !== null) {
    const ranges: Record<Spot['type'], [number, number][]> = {
      beach: [[0, 0.35], [0.3, 0.65], [0.5, 1], [1.2, 1], [1.8, 0.55], [2.5, 0.15], [3.5, 0]],
      rock: [[0, 0.35], [0.25, 0.65], [0.4, 1], [1, 1], [1.5, 0.45], [2.2, 0.1], [3, 0]],
      pier: [[0, 0.35], [0.25, 0.65], [0.4, 1], [1.1, 1], [1.8, 0.5], [2.6, 0.1], [3.5, 0]],
      mixed: [[0, 0.35], [0.25, 0.65], [0.4, 1], [1, 1], [1.6, 0.45], [2.4, 0.1], [3.2, 0]],
    };
    let swellPoints = 15 * curve(current.waveHeight, ranges[spot.type]);
    swellAvailable += 15;
    const period = current.swellPeriod ?? current.wavePeriod;
    if (period !== null) {
      swellPoints += 6 * curve(period, [[3, 0.1], [5, 0.35], [7, 0.65], [9, 0.9], [11, 1], [14, 1]]);
      swellAvailable += 6;
    }
    if (current.waveDirection !== null) {
      const waveDiff = angleDiff(current.waveDirection, spot.facingAngle);
      swellPoints += 4 * clamp(1 - waveDiff / 180);
      swellAvailable += 4;
    }
    swell = (swellPoints / swellAvailable) * 25;
    if (swell / 25 >= 0.85) reasons.push('Mar en su punto para este spot');
    if (current.waveHeight >= 2) reasons.push('Oleaje alto');
  } else {
    reasons.push('Sin datos de oleaje: confianza reducida');
  }

  // Marea: 20, respetando optimalTide y coeficiente sin duplicar fase lunar.
  let tide: number | null = null;
  if (current.tideState !== null) {
    const base = current.tideState === 'rising' ? 0.88 : current.tideState === 'falling' ? 0.76 : 0.42;
    let optimalFactor = 1;
    if (spot.optimalTide && spot.optimalTide !== 'any') {
      const matches =
        spot.optimalTide === current.tideState ||
        (spot.optimalTide === 'high' && current.tideState === 'slack') ||
        (spot.optimalTide === 'low' && current.tideState === 'slack');
      optimalFactor = matches ? 1.12 : 0.78;
      if (matches) reasons.push('Marea en el estado óptimo del spot');
    }
    const coefficientFactor = current.tideCoefficient
      ? curve(current.tideCoefficient, [[20, 0.82], [50, 0.92], [80, 1], [110, 1.05], [130, 1.02]])
      : 0.96;
    tide = 20 * clamp(base * optimalFactor * coefficientFactor);
  } else {
    reasons.push('Sin datos de marea: confianza reducida');
  }

  // Presión y tiempo: 15. Bajar no da el máximo si hay temporal o lluvia probable.
  const pressureDelta = pressure6hAgo === null ? 0 : current.pressure - pressure6hAgo;
  const trendRatio = curve(pressureDelta, [[-6, 0.72], [-3, 0.92], [-1.5, 1], [0, 0.84], [1.5, 0.62], [4, 0.42], [7, 0.3]]);
  const rainFactor = 1 - clamp(current.precipitationProbability / 100) * 0.35;
  const gustFactor = curve(current.windGusts, [[15, 1], [30, 0.92], [45, 0.72], [65, 0.45]]);
  const pressure = 15 * clamp(trendRatio * rainFactor * gustFactor);
  if (pressureTrend === 'falling' && current.windGusts < 35) reasons.push('Presión bajando');
  if (current.precipitationProbability >= 70) reasons.push('Lluvia muy probable');

  // Luz/solunar: 15 = amanecer/atardecer 9 + periodo mayor 4 + fase lunar máx. 2.
  let light: number | null = null;
  if (context.solunar) {
    const selectedAt = context.selectedAt ?? new Date(current.time);
    const distanceHours = (date: Date | null) =>
      date ? Math.abs(selectedAt.getTime() - date.getTime()) / 3600000 : Number.POSITIVE_INFINITY;
    const goldenDistance = Math.min(distanceHours(context.solunar.sunrise), distanceHours(context.solunar.sunset));
    const golden = 9 * Math.exp(-(goldenDistance ** 2) / (2 * 1.6 ** 2));
    const inMajor = context.solunar.majorPeriods.some(
      (period) => selectedAt >= period.start && selectedAt <= period.end
    );
    const major = inMajor ? 4 : 1.2;
    const moon = getMoonPhaseScore(context.solunar.moonPhase);
    light = clamp(golden + major + moon, 0, 15);
    if (golden >= 6) reasons.push('Cerca del amanecer o atardecer');
  }

  const blocks = [
    { value: wind, max: 25 },
    ...(swell === null ? [] : [{ value: swell, max: 25 }]),
    ...(tide === null ? [] : [{ value: tide, max: 20 }]),
    { value: pressure, max: 15 },
    ...(light === null ? [] : [{ value: light, max: 15 }]),
  ];
  const availableMax = blocks.reduce((sum, block) => sum + block.max, 0);
  let total = Math.round((blocks.reduce((sum, block) => sum + block.value, 0) / availableMax) * 100);

  const h = current.waveHeight;
  const maxSafe = spot.maxSafeWaveHeight ?? (spot.type === 'rock' ? 1.5 : 2.5);
  let safetyWarning: string | null = null;
  if (h !== null && (spot.type === 'rock' || spot.type === 'mixed') && h >= maxSafe) {
    safetyWarning = `¡Precaución! Oleaje de ${h.toFixed(1)}m en ${spot.type === 'rock' ? 'roca' : 'zona mixta'}. Índice limitado a 39 por seguridad.`;
    total = Math.min(total, 39);
  } else if (h !== null && spot.type === 'rock' && current.tideState === 'rising' && h + 1e-9 >= maxSafe * 0.8) {
    safetyWarning = `Ojo con la pleamar: marea subiendo con ${h.toFixed(1)}m de ola. Índice limitado a 59 por seguridad.`;
    total = Math.min(total, 59);
  }

  const label: FishingScore['label'] =
    total >= 90 ? 'Épica' : total >= 75 ? 'Muy buena' : total >= 55 ? 'Buena' : total >= 35 ? 'Regular' : 'Mala';

  return {
    total,
    label,
    windRelation,
    pressureTrend,
    safetyWarning,
    confidence: availableMax,
    reasons: reasons.slice(0, 3),
    breakdown: {
      wind: round1(wind),
      swell: round1(swell ?? 0),
      tide: round1(tide ?? 0),
      pressure: round1(pressure),
      light: round1(light ?? 0),
    },
  };
}
