import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ForecastHour } from '../../types/fishing';
import { HourlyStrip } from './HourlyStrip';

function hour(index: number, overrides: Partial<ForecastHour> = {}): ForecastHour {
  const day = index < 24 ? '11' : '12';
  const hourOfDay = String(index % 24).padStart(2, '0');
  return {
    time: `2026-04-${day}T${hourOfDay}:00`,
    temperature: 18.4,
    pressure: 1015,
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
    ...overrides,
  };
}

describe('HourlyStrip', () => {
  it('renders the heading and no hour buttons when there is no forecast', () => {
    render(<HourlyStrip hours={[]} selectedTime="" onSelectHour={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Previsión por horas' })).toBeInTheDocument();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('shows at most 24 hours with rounded wind, wave and temperature values', () => {
    const hours = Array.from({ length: 30 }, (_, index) => hour(index));

    render(<HourlyStrip hours={hours} selectedTime={hours[10].time} onSelectHour={vi.fn()} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(24);
    expect(buttons[0]).toHaveTextContent('00:00');
    expect(buttons[0]).toHaveTextContent('13');
    expect(buttons[0]).toHaveTextContent('0.8m');
    expect(buttons[0]).toHaveTextContent('18°C');
    expect(buttons[10].className).toContain('border-sky-500');
    expect(buttons[9].className).not.toContain('border-sky-500');
  });

  it('reports the full forecast hour when a time is selected', async () => {
    const user = userEvent.setup();
    const hours = [hour(10), hour(11), hour(12)];
    const onSelectHour = vi.fn();
    render(<HourlyStrip hours={hours} selectedTime={hours[0].time} onSelectHour={onSelectHour} />);

    await user.click(screen.getByRole('button', { name: /12:00/ }));

    expect(onSelectHour).toHaveBeenCalledTimes(1);
    expect(onSelectHour).toHaveBeenCalledWith(hours[2]);
  });

  it('shows a placeholder for missing wave height', () => {
    render(
      <HourlyStrip
        hours={[hour(10, { waveHeight: null })]}
        selectedTime="2026-04-11T10:00"
        onSelectHour={vi.fn()}
      />
    );

    expect(screen.getByRole('button')).toHaveTextContent('--m');
  });
});

describe('HourlyStrip score circles', () => {
  it('shows a circular index for each hour', () => {
    const hours = [hour(10), hour(11)];
    render(
      <HourlyStrip
        hours={hours}
        selectedTime={hours[0].time}
        onSelectHour={vi.fn()}
        scoresByTime={{ [hours[0].time]: 78, [hours[1].time]: 42 }}
      />
    );
    expect(screen.getByRole('img', { name: 'Índice 78 de 100' })).toHaveTextContent('78');
    expect(screen.getByRole('img', { name: 'Índice 42 de 100' })).toHaveTextContent('42');
  });
});
