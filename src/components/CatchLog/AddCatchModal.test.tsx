import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ForecastHour, Spot } from '../../types/fishing';
import { AddCatchModal } from './AddCatchModal';

const spots: Spot[] = [
  { id: 'samil', name: 'Samil', lat: 42.2098, lon: -8.7785, type: 'beach', facingAngle: 290 },
  { id: 'canido', name: 'Canido', lat: 42.2, lon: -8.79, type: 'rock', facingAngle: 270 },
];

const currentConditions: ForecastHour = {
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

describe('AddCatchModal', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-04-11T10:30:00.000Z'));
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000021');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('saves a trimmed catch with the selected spot and current conditions', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        onClose={onClose}
        onSave={onSave}
      />
    );

    expect(screen.getByText(/13 km\/h, 0\.8 m de ola y 1015 hPa/)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox'), 'canido');
    await user.type(screen.getByPlaceholderText(/Especie/), '  Lubina  ');
    await user.type(screen.getByPlaceholderText('Tu nombre'), '  Alberto  ');
    await user.type(screen.getByPlaceholderText('Peso (kg)'), '1.25');
    await user.type(screen.getByPlaceholderText(/Cebo o señuelo/), '  Minnow blanco  ');
    await user.click(screen.getByRole('button', { name: 'Guardar captura' }));

    expect(onSave).toHaveBeenCalledWith({
      id: '00000000-0000-4000-8000-000000000021',
      spotId: 'canido',
      author: 'Alberto',
      species: 'Lubina',
      weightKg: 1.25,
      baitOrLure: 'Minnow blanco',
      photoUrl: undefined,
      caughtAt: '2026-04-11',
      createdAt: expect.stringMatching(/^2026-04-11T10:30:00\.\d{3}Z$/),
      conditions: {
        tideState: 'rising',
        waveHeight: 0.84,
        wavePeriod: 8,
        windSpeed: 12.6,
        windDirection: 250,
        pressure: 1015.4,
      },
    }, undefined, false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses anonymous author and undefined weight when optional fields are empty', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSave = vi.fn();
    render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={{ ...currentConditions, waveHeight: null }}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    expect(screen.getByText(/-- m de ola/)).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText(/Especie/), 'Sargo');
    await user.type(screen.getByPlaceholderText(/Cebo o señuelo/), 'Coreano');
    await user.click(screen.getByRole('button', { name: 'Guardar captura' }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ author: 'Anónimo', weightKg: undefined, spotId: 'samil' }),
      undefined,
      false
    );
  });

  it('does not save when required text contains only spaces', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        onClose={onClose}
        onSave={onSave}
      />
    );

    await user.type(screen.getByPlaceholderText(/Especie/), '   ');
    await user.type(screen.getByPlaceholderText(/Cebo o señuelo/), '   ');
    await user.click(screen.getByRole('button', { name: 'Guardar captura' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes without saving from the close button', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClose = vi.fn();
    const { container } = render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        onClose={onClose}
        onSave={vi.fn()}
      />
    );

    const closeButton = container.querySelector('button[type="button"]');
    expect(closeButton).not.toBeNull();
    await user.click(closeButton as HTMLButtonElement);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
