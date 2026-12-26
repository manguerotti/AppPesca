import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FishingScore } from '../../types/fishing';
import { ScoreGauge } from './ScoreGauge';

const score: FishingScore = {
  total: 72,
  label: 'Buena',
  windRelation: 'offshore',
  pressureTrend: 'stable',
  safetyWarning: null,
  confidence: 100,
  reasons: ['Viento favorable'],
  breakdown: {
    wind: 22,
    swell: 18,
    pressure: 12,
    tide: 12,
    light: 8,
  },
};

describe('ScoreGauge', () => {
  it('replaces the provisional score with a loading status while tides update', () => {
    render(<ScoreGauge score={score} loading />);

    expect(screen.getByRole('status')).toHaveTextContent('Actualizando índice...');
    expect(screen.queryByText('72')).not.toBeInTheDocument();
    expect(screen.queryByText('Buena')).not.toBeInTheDocument();
    expect(screen.queryByText('Marea')).not.toBeInTheDocument();
  });

  it('shows the resolved score when it is not loading', () => {
    render(<ScoreGauge score={score} />);

    expect(screen.getByText('72')).toBeInTheDocument();
    expect(screen.getByText('Buena')).toBeInTheDocument();
    expect(screen.getByText('Luz')).toBeInTheDocument();
    expect(screen.getByText(/Confianza: 100%/)).toBeInTheDocument();
  });
});
