import { fetchMarineForecast } from '../api/marine';
import { fetchWeatherForecast } from '../api/openMeteo';
import { fetchTidesRange } from '../api/tides';
import type { CatchLog, Spot } from '../types/fishing';
import { getLocalDateKey } from './forecast-selection';
import { calculateFishingScore } from './scoring';
import { getSolunarData } from './solunar';
import { buildForecastHour, type SpotForecastData } from './spot-comparison';

export type CatchConditions = CatchLog['conditions'];

function minutesBetween(from: Date, to: Date | null): number | null {
  return to ? Math.round((to.getTime() - from.getTime()) / 60000) : null;
}

export function buildMoonOnlyConditions(spot: Spot, capturedAt: Date): CatchConditions {
  const solunar = getSolunarData(capturedAt, spot.lat, spot.lon);
  return {
    tideState: null,
    waveHeight: null,
    wavePeriod: null,
    windSpeed: 0,
    windDirection: 0,
    pressure: 0,
    moonPhase: solunar.moonPhase,
    moonIllumination: solunar.moonIllumination,
    moonPhaseName: solunar.moonPhaseName,
    capturedAt: capturedAt.toISOString(),
    tideHeight: null,
    tideCoefficient: null,
    waveDirection: null,
    windGusts: null,
    pressureTrend: null,
    pressureChange6h: null,
    precipitationProbability: null,
    temperature: null,
    seaSurfaceTemp: null,
    fishingScore: null,
    fishingScoreLabel: null,
    fishingScoreConfidence: null,
    fishingScoreBreakdown: null,
    minutesToSunrise: minutesBetween(capturedAt, solunar.sunrise),
    minutesToSunset: minutesBetween(capturedAt, solunar.sunset),
    inMajorSolunarPeriod: solunar.majorPeriods.some(
      (period) => capturedAt >= period.start && capturedAt <= period.end
    ),
    conditionsSource: 'moon-only',
  };
}

export function buildCatchConditions(
  data: SpotForecastData,
  capturedAt: Date
): CatchConditions {
  const pad = (value: number) => String(value).padStart(2, '0');
  const timeKey = `${capturedAt.getFullYear()}-${pad(capturedAt.getMonth() + 1)}-${pad(capturedAt.getDate())}T${pad(capturedAt.getHours())}:00`;
  const built = buildForecastHour(data, timeKey);
  if (!built) return buildMoonOnlyConditions(data.spot, capturedAt);

  const solunar = getSolunarData(capturedAt, data.spot.lat, data.spot.lon);
  const score = calculateFishingScore(data.spot, built.hour, built.pressure6hAgo, {
    solunar,
    selectedAt: capturedAt,
  });

  return {
    tideState: built.hour.tideState,
    waveHeight: built.hour.waveHeight,
    wavePeriod: built.hour.wavePeriod,
    windSpeed: built.hour.windSpeed,
    windDirection: built.hour.windDirection,
    pressure: built.hour.pressure,
    moonPhase: solunar.moonPhase,
    moonIllumination: solunar.moonIllumination,
    moonPhaseName: solunar.moonPhaseName,
    capturedAt: capturedAt.toISOString(),
    tideHeight: built.hour.tideHeight,
    tideCoefficient: built.hour.tideCoefficient ?? null,
    waveDirection: built.hour.waveDirection,
    windGusts: built.hour.windGusts,
    pressureTrend: score.pressureTrend,
    pressureChange6h: built.pressure6hAgo === null ? null : built.hour.pressure - built.pressure6hAgo,
    precipitationProbability: built.hour.precipitationProbability,
    temperature: built.hour.temperature,
    seaSurfaceTemp: built.hour.seaSurfaceTemp,
    fishingScore: score.total,
    fishingScoreLabel: score.label,
    fishingScoreConfidence: score.confidence,
    fishingScoreBreakdown: score.breakdown,
    minutesToSunrise: minutesBetween(capturedAt, solunar.sunrise),
    minutesToSunset: minutesBetween(capturedAt, solunar.sunset),
    inMajorSolunarPeriod: solunar.majorPeriods.some(
      (period) => capturedAt >= period.start && capturedAt <= period.end
    ),
    conditionsSource: 'forecast',
  };
}

export async function resolveCatchConditions(
  spot: Spot,
  capturedAt: Date
): Promise<CatchConditions> {
  const today = getLocalDateKey(new Date());
  const captureDay = getLocalDateKey(capturedAt);
  const maxDay = new Date();
  maxDay.setDate(maxDay.getDate() + 2);
  if (captureDay < today || captureDay > getLocalDateKey(maxDay)) {
    return buildMoonOnlyConditions(spot, capturedAt);
  }

  const [weather, marine, tides] = await Promise.all([
    fetchWeatherForecast(spot.lat, spot.lon, 3),
    fetchMarineForecast(spot.lat, spot.lon, 3),
    fetchTidesRange(spot.lat, spot.lon, today).catch(() => null),
  ]);
  return buildCatchConditions({ spot, weather, marine, tides }, capturedAt);
}
