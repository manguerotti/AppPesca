import type { ForecastHour } from '../types/fishing';

const getDayKey = (time: string) => time.slice(0, 10);

export function getForecastDayKeys(forecast: readonly ForecastHour[]): string[] {
  return [...new Set(forecast.map(({ time }) => getDayKey(time)))].sort();
}

export function getForecastHoursForDay(
  forecast: readonly ForecastHour[],
  dayKey: string
): ForecastHour[] {
  return forecast.filter(({ time }) => getDayKey(time) === dayKey);
}

export function getInitialForecastHour(
  forecast: readonly ForecastHour[],
  dayKey: string,
  now = new Date()
): ForecastHour | undefined {
  const dayHours = getForecastHoursForDay(forecast, dayKey);
  if (dayHours.length === 0) return undefined;
  if (dayKey !== getLocalDateKey(now)) return dayHours[0];

  const currentHour = `${dayKey}T${String(now.getHours()).padStart(2, '0')}`;
  return (
    dayHours.find(({ time }) => time.slice(0, 13) === currentHour) ??
    dayHours.find(({ time }) => time.slice(0, 13) > currentHour) ??
    forecast
      .filter(({ time }) => time.slice(0, 13) > currentHour)
      .sort((a, b) => a.time.localeCompare(b.time))[0]
  );
}

export function getVisibleForecastHours(
  forecast: readonly ForecastHour[],
  selectedDayKey: string,
  now = new Date()
): ForecastHour[] {
  const dayHours = getForecastHoursForDay(forecast, selectedDayKey);
  if (selectedDayKey !== getLocalDateKey(now)) return dayHours;

  const anchorHour = getInitialForecastHour(forecast, selectedDayKey, now);
  if (!anchorHour || getDayKey(anchorHour.time) !== selectedDayKey) return [];

  const anchorIndex = dayHours.findIndex((hour) => hour.time === anchorHour.time);
  if (anchorIndex < 0) return [];
  return dayHours.slice(Math.max(0, anchorIndex - 1));
}

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
