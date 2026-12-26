import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ForecastHour } from '../../types/fishing';
import { IndicatorCharts } from './IndicatorCharts';
function hour(time: string, temp: number): ForecastHour { return { time, temperature: temp, apparentTemperature: temp - 3, pressure: 1015, windSpeed: 12, windGusts: 24, windDirection: 250, precipitationProbability: 20, cloudCover: 40, waveHeight: 1.1, waveDirection: 260, wavePeriod: 9, swellHeight: 0.8, swellPeriod: 9, seaSurfaceTemp: 16, tideHeight: 2, tideState: 'rising' }; }
describe('IndicatorCharts', () => {
  it('shows indicator charts and expands one on tap', () => {
    const forecast = [hour('2026-12-26T12:00', 14), hour('2026-12-26T13:00', 15)];
    render(<IndicatorCharts forecast={forecast} selectedHour={forecast[0]} scoresByTime={{ '2026-12-26T12:00': 78, '2026-12-26T13:00': 80 }} />);
    expect(screen.getByRole('heading', { name: 'Evolución 72 h' })).toBeInTheDocument();
    expect(screen.getByText('Índice de pesca')).toBeInTheDocument();
    expect(screen.getByText('14° · sensación 11°')).toBeInTheDocument();
    const wind = screen.getByRole('button', { name: /Viento y rachas/ });
    fireEvent.click(wind); expect(wind).toHaveAttribute('aria-expanded', 'true');
  });
});
