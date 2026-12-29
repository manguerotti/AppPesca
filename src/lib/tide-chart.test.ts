import { describe, expect, it } from 'vitest';
import type { TideEvent, TideSeriesPoint } from '../api/tides';
import {
  formatTideAxisDay,
  formatTideAxisTick,
  formatTideTooltipLabel,
  getCurrentMarkerTime,
  getCurrentTideTimeKey,
  getInitialTideScrollLeft,
  getTideChartTickLabels,
  getTideChartTicks,
  getUpcomingTideEvents,
} from './tide-chart';

const hourly: TideSeriesPoint[] = Array.from({ length: 72 }, (_, index) => {
  const time = new Date(Date.UTC(2026, 3, 11, index)).toISOString().slice(0, 16);
  return { time, height: 1 + index / 100, state: 'rising' };
});

describe('tide chart helpers', () => {
  it('creates a tick for every hour of the three days', () => {
    const ticks = getTideChartTicks(hourly);

    expect(ticks).toHaveLength(72);
    expect(ticks[0]).toBe('2026-04-11T00:00');
    expect(ticks[1]).toBe('2026-04-11T01:00');
    expect(ticks[23]).toBe('2026-04-11T23:00');
    expect(ticks[24]).toBe('2026-04-12T00:00');
    expect(ticks[71]).toBe('2026-04-13T23:00');
    expect(ticks.map(formatTideAxisTick)).toEqual(
      Array.from({ length: 3 }, () =>
        Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`)
      ).flat()
    );
    expect(formatTideAxisDay('2026-04-12T00:00')).toBe('12/04');
    expect(formatTideAxisDay('2026-04-12T01:00')).toBeUndefined();
    expect(formatTideTooltipLabel('2026-04-12T06:00')).toBe('12/04/2026 · 06:00');
  });

  it('centra el desplazamiento inicial con 24 px de espaciado por hora', () => {
    // 2026-04-12T06:00 es el índice 30: 30 × 24 − 320 / 2 = 560
    expect(getInitialTideScrollLeft(hourly, '2026-04-12T06:00', 320)).toBe(560);
    // 2026-04-11T00:00 es el índice 0: se queda en el límite izquierdo
    expect(getInitialTideScrollLeft(hourly, '2026-04-11T00:00', 320)).toBe(0);
  });

  it('avanza exactamente 24 px por cada hora adicional en el scroll', () => {
    const seis = getInitialTideScrollLeft(hourly, '2026-04-12T06:00', 320);
    const siete = getInitialTideScrollLeft(hourly, '2026-04-12T07:00', 320);
    expect(siete - seis).toBe(24);
  });

  it('muestra una etiqueta cada 3 horas sin reducir los datos del gráfico', () => {
    const labels = getTideChartTickLabels(hourly);

    // 72 horas / paso 3 = 24 etiquetas
    expect(labels).toHaveLength(24);
    expect(labels[0]).toBe('2026-04-11T00:00');
    expect(labels[1]).toBe('2026-04-11T03:00');
    expect(labels[2]).toBe('2026-04-11T06:00');
    expect(labels[23]).toBe('2026-04-13T21:00');
  });

  it('permite configurar el paso entre etiquetas', () => {
    const labels = getTideChartTickLabels(hourly, 6);

    // 72 horas / paso 6 = 12 etiquetas
    expect(labels).toHaveLength(12);
    expect(labels[0]).toBe('2026-04-11T00:00');
    expect(labels[1]).toBe('2026-04-11T06:00');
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
