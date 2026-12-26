import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PersonalStatsScreen } from './PersonalStatsScreen';
import type { CatchLog, Spot } from '../../types/fishing';

const spots: Spot[] = [
  { id: 'samil', name: 'Samil', lat: 42.2, lon: -8.7, type: 'beach', facingAngle: 270 },
];

const catches: CatchLog[] = [{
  id: 'catch-1', spotId: 'samil', author: 'Alberto', species: 'Lubina', weightKg: 1.5,
  baitOrLure: 'Minnow', caughtAt: '2026-04-11', createdAt: '2026-04-11T10:00:00.000Z',
  conditions: {
    tideState: 'rising', waveHeight: 0.8, wavePeriod: 9,
    windSpeed: 10, windDirection: 90, pressure: 1015,
    moonPhaseName: 'Luna llena',
  },
}];

describe('PersonalStatsScreen', () => {
  it('shows personal totals and groups', () => {
    render(<PersonalStatsScreen catches={catches} spots={spots} />);
    expect(screen.getByRole('heading', { name: /Estadísticas personales/ })).toBeInTheDocument();
    expect(screen.getByText('Especies más pescadas')).toBeInTheDocument();
    expect(screen.getAllByText(/Lubina/).length).toBeGreaterThan(0);
    expect(screen.getByText('Mejores spots')).toBeInTheDocument();
    expect(screen.getByText(/Samil/)).toBeInTheDocument();
    expect(screen.getByText(/Luna llena/)).toBeInTheDocument();
  });

  it('shows an empty state', () => {
    render(<PersonalStatsScreen catches={[]} spots={spots} />);
    expect(screen.getByText(/Registra tu primera captura/)).toBeInTheDocument();
  });
});
