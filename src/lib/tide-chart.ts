import type { TideEvent, TideSeriesPoint } from '../api/tides';

export const TIDE_CHART_POINT_WIDTH = 24;

export function getTideChartTicks(hourly: readonly TideSeriesPoint[]): string[] {
  return hourly.map(({ time }) => time);
}

export function getTideChartTickLabels(
  hourly: readonly TideSeriesPoint[],
  step = 3
): string[] {
  return hourly
    .map(({ time }, index) => ({ time, index }))
    .filter(({ index }) => index % step === 0)
    .map(({ time }) => time);
}

export function formatTideAxisTick(time: string): string {
  return time.slice(11, 16);
}

export function formatTideAxisDay(time: string): string | undefined {
  return time.slice(11, 16) === '00:00'
    ? `${time.slice(8, 10)}/${time.slice(5, 7)}`
    : undefined;
}

export function formatTideTooltipLabel(time: string): string {
  return `${time.slice(8, 10)}/${time.slice(5, 7)}/${time.slice(0, 4)} · ${time.slice(11, 16)}`;
}

export function getInitialTideScrollLeft(
  hourly: readonly TideSeriesPoint[],
  currentTimeIso: string | undefined,
  viewportWidth: number,
  pointWidth = TIDE_CHART_POINT_WIDTH
): number {
  const currentIndex = hourly.findIndex(({ time }) => time === currentTimeIso);
  if (currentIndex < 0) return 0;

  const maxScrollLeft = Math.max(0, hourly.length * pointWidth - viewportWidth);
  const centeredScrollLeft = currentIndex * pointWidth - viewportWidth / 2;
  return Math.max(0, Math.min(centeredScrollLeft, maxScrollLeft));
}

export function getCurrentTideTimeKey(now: Date): string {
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `${date}T${String(now.getHours()).padStart(2, '0')}:00`;
}

export function getCurrentMarkerTime(
  hourly: readonly TideSeriesPoint[],
  currentTimeIso: string | undefined
): string | undefined {
  return hourly.find(({ time }) => time === currentTimeIso)?.time;
}

export function getUpcomingTideEvents(
  events: readonly TideEvent[],
  visibleStartIso: string | undefined,
  count = 4
): TideEvent[] {
  if (!visibleStartIso) return [];
  return events
    .filter(({ time }) => time >= visibleStartIso)
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, count);
}
