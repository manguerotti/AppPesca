import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ForecastHour } from '../../types/fishing';
import { WeatherForecast } from './WeatherForecast';

function hour(time: string, overrides: Partial<ForecastHour> = {}): ForecastHour {
  return {
    time, temperature: 14.4, apparentTemperature: 11.6, pressure: 1015, windSpeed: 12, windGusts: 24,
    windDirection: 250, precipitationProbability: 20, cloudCover: 45, waveHeight: 1, waveDirection: 260,
    wavePeriod: 8, swellHeight: 0.8, swellPeriod: 9, seaSurfaceTemp: 16, tideHeight: 2, tideState: 'rising',
    ...overrides,
  };
}

describe('WeatherForecast', () => {
  it('shows selected weather with apparent temperature, next hours and days', () => {
    const forecast = [
      hour('2026-12-26T12:00'),
      hour('2026-12-26T13:00', { temperature: 15, precipitationProbability: 60, cloudCover: 90 }),
      hour('2026-12-27T12:00', { temperature: 10, precipitationProbability: 70 }),
    ];
    render(<WeatherForecast forecast={forecast} selectedHour={forecast[0]} />);
    expect(screen.getByRole('heading', { name: 'Pronóstico del tiempo' })).toBeInTheDocument();
    expect(screen.getByText('Sensación 12°')).toBeInTheDocument();
    expect(screen.getByText('Nublado con claros')).toBeInTheDocument();
    expect(screen.getByText('Hoy')).toBeInTheDocument();
    expect(screen.getByText('10–10°')).toBeInTheDocument();
  });
});
