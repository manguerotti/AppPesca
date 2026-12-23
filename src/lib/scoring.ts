import type { Spot, ForecastHour, FishingScore, WindRelation } from '../types/fishing';

/**
 * Calcula la relación entre la dirección de la que viene el viento
 * y el ángulo hacia el que mira el pesquero (0-360°).
 */
export function getWindRelation(windDirection: number, facingAngle: number): WindRelation {
  const diff = Math.abs((((windDirection - facingAngle + 180) % 360) + 360) % 360 - 180);

  if (diff <= 55) return 'onshore'; // De cara
  if (diff >= 125) return 'offshore'; // De espalda
  return 'cross-shore'; // De lado
}

/**
 * Calcula la tendencia de la presión comparando la hora actual con 6h antes.
 */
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

/**
 * Evalúa las condiciones de pesca desde costa (0-100).
 */
export function calculateFishingScore(
  spot: Spot,
  current: ForecastHour,
  pressure6hAgo: number | null = null
): FishingScore {
  const windRelation = getWindRelation(current.windDirection, spot.facingAngle);
  const pressureTrend = getPressureTrend(current.pressure, pressure6hAgo);

  // 1. Viento (0 - 30 pts)
  let windScore = 30;
  const speed = current.windSpeed;
  if (windRelation === 'onshore') {
    if (speed > 25) windScore = 4;
    else if (speed > 18) windScore = 10;
    else if (speed > 12) windScore = 18;
    else windScore = 24;
  } else if (windRelation === 'cross-shore') {
    if (speed > 30) windScore = 8;
    else if (speed > 20) windScore = 15;
    else if (speed > 12) windScore = 22;
    else windScore = 27;
  } else {
    // Offshore: favorece el lance y limpia la ola hasta cierto punto
    if (speed > 35) windScore = 14;
    else if (speed > 25) windScore = 22;
    else windScore = 30;
  }

  // 2. Oleaje y periodo (0 - 30 pts)
  let swellScore = 18;
  const h = current.waveHeight ?? 0;
  const p = current.swellPeriod ?? current.wavePeriod ?? 8;

  if (spot.type === 'beach') {
    // Playa: ideal entre 0.5m y 1.2m con periodo largo
    if (h >= 0.5 && h <= 1.2) swellScore = 24;
    else if (h < 0.5) swellScore = 16; // Mar muy plato
    else if (h <= 1.8) swellScore = 14;
    else swellScore = 4;
  } else {
    // Roca / Espigón / Mixto: algo menos de ola por seguridad y espuma limpia
    if (h >= 0.4 && h <= 1.0) swellScore = 24;
    else if (h < 0.4) swellScore = 15;
    else if (h <= 1.5) swellScore = 10;
    else swellScore = 2;
  }

  // Bonus / penalización por periodo (segundos)
  if (p >= 10) swellScore += 6; // Mar de fondo limpio
  else if (p >= 8) swellScore += 3;
  else if (p < 6) swellScore -= 4; // Mar de viento incómodo
  swellScore = Math.max(0, Math.min(30, swellScore));

  // 3. Presión atmosférica (0 - 20 pts)
  let pressureScore = 12;
  if (pressureTrend === 'falling') pressureScore = 20; // Suele activar al pez
  else if (pressureTrend === 'stable') pressureScore = 16;
  else pressureScore = 10;

  // 4. Marea (0 - 20 pts)
  let tideScore = 12;
  if (current.tideState === 'rising') tideScore = 20;
  else if (current.tideState === 'falling') tideScore = 16;
  else if (current.tideState === 'slack') tideScore = 8;

  // Aviso de seguridad en roca/espigón
  let safetyWarning: string | null = null;
  const maxSafe = spot.maxSafeWaveHeight ?? (spot.type === 'rock' ? 1.5 : 2.5);
  if ((spot.type === 'rock' || spot.type === 'mixed') && h >= maxSafe) {
    safetyWarning = `¡Precaución! Oleaje de ${h.toFixed(1)}m en ${spot.type === 'rock' ? 'roca' : 'zona mixta'}.`;
  } else if (spot.type === 'rock' && current.tideState === 'rising' && h + 1e-9 >= maxSafe * 0.8) {
    safetyWarning = `Ojo con la pleamar: marea subiendo con ${h.toFixed(1)}m de ola.`;
  }

  const total = Math.max(0, Math.min(100, windScore + swellScore + pressureScore + tideScore));

  let label: FishingScore['label'] = 'Regular';
  if (total >= 80) label = 'Épica';
  else if (total >= 60) label = 'Buena';
  else if (total < 40) label = 'Mala';

  return {
    total,
    label,
    windRelation,
    pressureTrend,
    safetyWarning,
    breakdown: {
      wind: windScore,
      swell: swellScore,
      pressure: pressureScore,
      tide: tideScore,
    },
  };
}