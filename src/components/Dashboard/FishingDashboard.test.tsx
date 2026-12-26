import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FishingScore, ForecastHour, Spot } from '../../types/fishing';
import { FishingDashboard } from './FishingDashboard';

const spot: Spot = {
  id: 'samil',
  name: 'Samil',
  lat: 42.2098,
  lon: -8.7785,
  type: 'beach',
  facingAngle: 290,
};

const current: ForecastHour = {
  time: '2026-04-11T10:00',
  temperature: 18,
  pressure: 1015.4,
  windSpeed: 12.6,
  windGusts: 20,
  windDirection: 250,
  precipitationProbability: 0,
  cloudCover: 10,
  waveHeight: 0.84,
  waveDirection: 260,
  wavePeriod: 8,
  swellHeight: 0.7,
  swellPeriod: 9,
  seaSurfaceTemp: 16,
  tideHeight: 2,
  tideState: 'rising',
};

const score: FishingScore = {
  total: 72,
  label: 'Buena',
  windRelation: 'cross-shore',
  pressureTrend: 'falling',
  safetyWarning: null,
  confidence: 100,
  reasons: ['Viento favorable'],
  breakdown: { wind: 22, swell: 18, pressure: 12, tide: 12, light: 8 },
};

describe('FishingDashboard', () => {
  it('shows the spot, score and rounded forecast conditions', () => {
    render(<FishingDashboard spot={spot} current={current} score={score} />);

    expect(screen.getByRole('heading', { name: 'Samil' })).toBeInTheDocument();
    expect(screen.getByText(/beach · Orientación 290°/i)).toBeInTheDocument();
    expect(screen.getByText('72')).toBeInTheDocument();
    expect(screen.getByText(/13/)).toBeInTheDocument();
    expect(screen.getByText('De lado (cross-shore)')).toBeInTheDocument();
    expect(screen.getByText(/0\.8/)).toBeInTheDocument();
    expect(screen.getByText('Periodo: 9 s')).toBeInTheDocument();
    expect(screen.getByText(/1015/)).toBeInTheDocument();
    expect(screen.getByText('Tendencia: Bajando')).toBeInTheDocument();
  });

  it.each([
    ['onshore', 'De cara (onshore)', 'rising', 'Tendencia: Subiendo'],
    ['offshore', 'De espalda (offshore)', 'stable', 'Tendencia: Estable'],
  ] as const)('labels %s wind and %s pressure', (windRelation, windLabel, pressureTrend, trendLabel) => {
    render(
      <FishingDashboard
        spot={spot}
        current={current}
        score={{ ...score, windRelation, pressureTrend }}
      />
    );

    expect(screen.getByText(windLabel)).toBeInTheDocument();
    expect(screen.getByText(trendLabel)).toBeInTheDocument();
  });

  it('shows placeholders when marine data is unavailable and falls back to wave period', () => {
    const { rerender } = render(
      <FishingDashboard
        spot={spot}
        current={{ ...current, waveHeight: null, swellPeriod: null, wavePeriod: 7 }}
        score={score}
      />
    );

    expect(screen.getByText(/--/)).toBeInTheDocument();
    expect(screen.getByText('Periodo: 7 s')).toBeInTheDocument();

    rerender(
      <FishingDashboard
        spot={spot}
        current={{ ...current, waveHeight: null, swellPeriod: null, wavePeriod: null }}
        score={score}
      />
    );
    expect(screen.getByText('Periodo: -- s')).toBeInTheDocument();
  });

  it('passes the loading state to the score gauge', () => {
    render(<FishingDashboard spot={spot} current={current} score={score} scoreLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Actualizando índice...');
    expect(screen.queryByText('72')).not.toBeInTheDocument();
    expect(screen.getByText('De lado (cross-shore)')).toBeInTheDocument();
  });

  it('shows moon phase, illumination and sun/moon times', () => {
    render(
      <FishingDashboard
        spot={spot}
        current={current}
        score={score}
        solunar={{
          sunrise: new Date('2026-04-11T07:00:00'),
          sunset: new Date('2026-04-11T20:30:00'),
          moonrise: new Date('2026-04-11T19:00:00'),
          moonset: new Date('2026-04-11T06:00:00'),
          moonPhase: 0.5,
          moonIllumination: 0.98,
          moonPhaseName: 'Luna llena',
          majorPeriods: [],
        }}
      />
    );
    expect(screen.getByText(/Luna llena · 98% iluminada/)).toBeInTheDocument();
    expect(screen.getByText(/Amanecer/)).toBeInTheDocument();
    expect(screen.getByText(/Salida Luna/)).toBeInTheDocument();
  });
});
