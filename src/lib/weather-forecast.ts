import type { ForecastHour } from '../types/fishing';

export type WeatherKind = 'sunny' | 'partly-cloudy' | 'cloudy' | 'drizzle' | 'rain';

export function getWeatherKind(hour: Pick<ForecastHour, 'cloudCover' | 'precipitationProbability'>): WeatherKind {
  if (hour.precipitationProbability >= 50) return 'rain';
  if (hour.precipitationProbability >= 25) return 'drizzle';
  if (hour.cloudCover >= 75) return 'cloudy';
  if (hour.cloudCover >= 30) return 'partly-cloudy';
  return 'sunny';
}

export function getWeatherLabel(kind: WeatherKind): string {
  return {
    sunny: 'Despejado',
    'partly-cloudy': 'Nublado con claros',
    cloudy: 'Cubierto',
    drizzle: 'Lluvia débil',
    rain: 'Lluvia',
  }[kind];
}

export interface WeatherDaySummary {
  dateKey: string;
  kind: WeatherKind;
  minTemperature: number;
  maxTemperature: number;
  maxPrecipitationProbability: number;
  maxWindSpeed: number;
}

export function summarizeWeatherDays(hours: ForecastHour[]): WeatherDaySummary[] {
  const byDay = new Map<string, ForecastHour[]>();
  for (const hour of hours) {
    const dateKey = hour.time.slice(0, 10);
    byDay.set(dateKey, [...(byDay.get(dateKey) ?? []), hour]);
  }
  return [...byDay.entries()].slice(0, 3).map(([dateKey, dayHours]) => {
    const representative = [...dayHours].sort(
      (a, b) => b.precipitationProbability - a.precipitationProbability || b.cloudCover - a.cloudCover
    )[0];
    return {
      dateKey,
      kind: getWeatherKind(representative),
      minTemperature: Math.min(...dayHours.map((hour) => hour.temperature)),
      maxTemperature: Math.max(...dayHours.map((hour) => hour.temperature)),
      maxPrecipitationProbability: Math.max(...dayHours.map((hour) => hour.precipitationProbability)),
      maxWindSpeed: Math.max(...dayHours.map((hour) => hour.windSpeed)),
    };
  });
}
