import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TideData } from '../../api/tides';
import { TideChart } from './TideChart';

const emptyTides: TideData = {
  stationName: 'Vigo',
  events: [],
  hourly: [],
  isFallback: false,
};

const rangeTides: TideData = {
  stationName: 'Vigo',
  events: [
    { time: '2026-04-11T08:00', type: 'low', height: 0.5 },
    { time: '2026-04-11T20:00', type: 'high', height: 2.5 },
    { time: '2026-04-12T02:00', type: 'low', height: 0.4 },
  ],
  hourly: Array.from({ length: 72 }, (_, index) => ({
    time: new Date(Date.UTC(2026, 3, 11, index)).toISOString().slice(0, 16),
    height: 1 + index / 100,
    state: 'rising' as const,
  })),
  isFallback: false,
};

describe('TideChart', () => {
  it('renders the three-day curve and date-qualified events', () => {
    render(<TideChart tides={rangeTides} currentTimeIso="2026-04-11T00:00" />);

    expect(screen.getByRole('heading', { name: 'Curva de mareas (72h)' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /desplázate horizontalmente/i })).toBeInTheDocument();
    expect(screen.getByText('11/04 · 08:00')).toBeInTheDocument();
    expect(screen.getByText('12/04 · 02:00')).toBeInTheDocument();
  });

  it('compacts the tide card while preserving the chart viewport height', () => {
    render(<TideChart tides={rangeTides} currentTimeIso="2026-04-11T00:00" />);

    const heading = screen.getByRole('heading', { name: 'Curva de mareas (72h)' });
    const tideCard = heading.closest('.rounded-2xl');
    const eventCard = screen.getByText('11/04 · 08:00').closest('.rounded-xl');

    expect(tideCard).toHaveClass('p-3');
    expect(heading.parentElement).toHaveClass('flex', 'items-center', 'justify-between');
    expect(screen.getByRole('region')).toHaveClass('h-52');
    expect(eventCard).toHaveClass('py-1.5');
  });

  it('opens the scroll viewport at the current full date and hour', () => {
    const { rerender } = render(
      <TideChart tides={rangeTides} currentTimeIso="2026-04-11T00:00" />
    );
    const viewport = screen.getByRole('region');
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 320 });

    rerender(<TideChart tides={rangeTides} currentTimeIso="2026-04-12T06:00" />);

    expect(viewport.scrollLeft).toBe(1280);
  });

  it('explains when the selected date has no tide data', () => {
    render(<TideChart tides={emptyTides} currentTimeIso="2026-04-12T10:00" />);

    expect(screen.getByRole('heading', { name: 'Curva de mareas (72h)' })).toBeInTheDocument();
    expect(screen.getByText('No hay datos de mareas para el rango de previsión.')).toBeInTheDocument();
  });
});
