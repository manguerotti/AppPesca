import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Spot } from '../../types/fishing';

vi.mock('../../api/openMeteo', () => ({
  fetchWeatherForecast: vi.fn(async () => Array.from({ length: 72 }, (_, hour) => {
    const date = new Date(); date.setHours(hour, 0, 0, 0);
    const pad = (value: number) => String(value).padStart(2, '0');
    return {
      time: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`,
      temperature: 18, pressure: 1015, windSpeed: 10, windGusts: 14,
      windDirection: 90, precipitationProbability: 0, cloudCover: 10,
    };
  })),
}));
vi.mock('../../api/marine', () => ({
  fetchMarineForecast: vi.fn(async () => []),
}));
vi.mock('../../api/tides', () => ({
  fetchTidesRange: vi.fn(async () => null),
}));

import { SpotComparisonScreen } from './SpotComparisonScreen';

const spots: Spot[] = [
  { id: 'samil', name: 'Samil', lat: 42.2, lon: -8.7, type: 'beach', facingAngle: 270 },
];

describe('SpotComparisonScreen', () => {
  it('loads and shows compared spots', async () => {
    const onSelectSpot = vi.fn();
    render(<SpotComparisonScreen spots={spots} onBack={vi.fn()} onSelectSpot={onSelectSpot} />);
    expect(screen.getByRole('heading', { name: /Dónde voy hoy/ })).toBeInTheDocument();
    const spotButton = await screen.findByRole('button', { name: /Samil/ });
    await userEvent.click(spotButton);
    expect(onSelectSpot).toHaveBeenCalledWith(spots[0], expect.stringMatching(/T\d{2}:00$/));
  });
});
