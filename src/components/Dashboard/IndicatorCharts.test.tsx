import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ForecastHour } from '../../types/fishing';
import { IndicatorChart } from './IndicatorCharts';
function hour(time: string, temp: number): ForecastHour { return { time, temperature: temp, apparentTemperature: temp - 3, pressure: 1015, windSpeed: 12, windGusts: 24, windDirection: 250, precipitationProbability: 20, cloudCover: 40, waveHeight: 1.1, waveDirection: 260, wavePeriod: 9, swellHeight: 0.8, swellPeriod: 9, seaSurfaceTemp: 16, tideHeight: 2, tideState: 'rising' }; }
describe('IndicatorChart', () => {
  it('expands with hour ticks and exact values', () => {
    const forecast = [hour('2026-12-26T12:00', 14), hour('2026-12-26T18:00', 13), hour('2026-12-27T00:00', 11)];
    render(<IndicatorChart title="Temperatura y sensación" value="14°" forecast={forecast} selectedHour={forecast[0]} series={[{ label: 'Temperatura', values: [14, 13, 11], color: '#fb7185', format: (v) => `${v}°` }, { label: 'Sensación', values: [11, 10, 8], color: '#fda4af', dashed: true, format: (v) => `${v}°` }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ampliar gráfico de Temperatura y sensación' }));
    expect(screen.getByText('Temperatura: 14° · Sensación: 11°')).toBeInTheDocument();
    expect(screen.getByText('18:00')).toBeInTheDocument();
    expect(screen.queryByText('Mañana')).not.toBeInTheDocument();
  });
});
