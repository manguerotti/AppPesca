import { describe, expect, it } from 'vitest';
import type { TideEvent, TideSeriesPoint } from '../api/tides';
import {
  formatTideAxisTick,
  formatTideTooltipLabel,
  getCurrentMarkerTime,
  getCurrentTideTimeKey,
  getInitialTideScrollLeft,
  getTideChartTicks,
  getUpcomingTideEvents,
} from './tide-chart';

const hourly: TideSeriesPoint[] = Array.from({ length: 72 }, (_, index) => {
  const time = new Date(Date.UTC(2026, 3, 11, index)).toISOString().slice(0, 16);
  return { time, height: 1 + index / 100, state: 'rising' };
});

describe('tide chart helpers', () => {
  it('creates sparse ticks while preserving each midnight as a day label', () => {
    const ticks = getTideChartTicks(hourly);

    expect(ticks).toEqual([
      '2026-04-11T00:00',
      '2026-04-11T06:00',
      '2026-04-11T12:00',
      '2026-04-11T18:00',
      '2026-04-12T00:00',
      '2026-04-12T06:00',
      '2026-04-12T12:00',
      '2026-04-12T18:00',
      '2026-04-13T00:00',
      '2026-04-13T06:00',
      '2026-04-13T12:00',
      '2026-04-13T18:00',
    ]);
    expect(formatTideAxisTick('2026-04-12T00:00')).toBe('12/04');
    expect(formatTideAxisTick('2026-04-12T06:00')).toBe('06');
    expect(formatTideTooltipLabel('2026-04-12T06:00')).toBe('12/04/2026 · 06:00');
  });

  it('centers the initial scroll on the matching full date and hour', () => {
    expect(
      getInitialTideScrollLeft(hourly, '2026-04-12T06:00', 320, 48)
    ).toBe(1280);
    expect(getInitialTideScrollLeft(hourly, '2026-04-11T00:00', 320, 48)).toBe(0);
  });

  it('builds the current local hour key independently of the selected forecast hour', () => {
    const now = new Date(2026, 3, 12, 10, 42);

    expect(getCurrentTideTimeKey(now)).toBe('2026-04-12T10:00');
  });

  it('uses the full timestamp for the current marker, not a repeated hour', () => {
    expect(getCurrentMarkerTime(hourly, '2026-04-12T10:00')).toBe('2026-04-12T10:00');
    expect(getCurrentMarkerTime(hourly, '2026-04-14T10:00')).toBeUndefined();
  });

  it('shows events from the visible time onward in chronological order', () => {
    const events: TideEvent[] = [
      { time: '2026-04-12T09:00', type: 'high', height: 2.7 },
      { time: '2026-04-11T21:00', type: 'high', height: 2.5 },
      { time: '2026-04-12T03:00', type: 'low', height: 0.3 },
    ];

    expect(getUpcomingTideEvents(events, '2026-04-12T00:00').map(({ time }) => time)).toEqual([
      '2026-04-12T03:00',
      '2026-04-12T09:00',
    ]);
  });
});
