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

describe('TideChart', () => {
  it('explains when the selected date has no tide data', () => {
    render(<TideChart tides={emptyTides} currentTimeIso="2026-04-12T10:00" />);

    expect(screen.getByText('No hay datos de mareas para este día.')).toBeInTheDocument();
  });
});
