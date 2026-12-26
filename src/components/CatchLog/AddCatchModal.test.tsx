import { fireEvent, render, screen } from '@testing-library/react';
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
      conditions: expect.objectContaining({
        tideState: 'rising',
        waveHeight: 0.84,
        wavePeriod: 8,
        windSpeed: 12.6,
        windDirection: 250,
        pressure: 1015.4,
        moonPhase: expect.any(Number),
        moonIllumination: expect.any(Number),
        moonPhaseName: expect.any(String),
      }),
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

  it('validates photos and saves a past catch without current conditions', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSave = vi.fn();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:preview'),
      revokeObjectURL: vi.fn(),
    });
    const { container } = render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    await user.type(screen.getByPlaceholderText(/Especie/), 'Dorada');
    await user.type(screen.getByPlaceholderText(/Cebo o señuelo/), 'Navaja');
    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
    await user.clear(dateInput);
    await user.type(dateInput, '2026-04-10');
    expect(screen.getByText(/No se atribuirán condiciones/)).toBeInTheDocument();

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['x'], 'nota.txt', { type: 'text/plain' })] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('JPEG, PNG o WebP');

    const photo = new File(['foto'], 'dorada.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [photo] } });
    expect(screen.getByAltText('Vista previa de la captura')).toHaveAttribute('src', 'blob:preview');
    await user.click(screen.getByRole('button', { name: 'Guardar captura' }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Dorada',
        caughtAt: '2026-04-10',
        conditions: expect.objectContaining({ windSpeed: 0, pressure: 0, waveHeight: null }),
      }),
      photo,
      false
    );
    vi.unstubAllGlobals();
  });

  it('edits an existing catch, removes its photo and reports save errors', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSave = vi.fn().mockRejectedValue(new Error('No se pudo subir la foto'));
    vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(), revokeObjectURL: vi.fn() });
    render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        initialCatch={{
          id: 'catch-1',
          spotId: 'canido',
          author: 'Alberto',
          species: 'Lubina',
          weightKg: 1.2,
          baitOrLure: 'Minnow',
          photoUrl: 'user-1/lubina.jpg',
          caughtAt: '2026-04-11',
          createdAt: '2026-04-11T10:00:00.000Z',
          conditions: {
            tideState: 'rising', waveHeight: 0.8, wavePeriod: 8,
            windSpeed: 12, windDirection: 250, pressure: 1015,
          },
        }}
        initialPhotoUrl="https://example.test/lubina.jpg"
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    expect(screen.getByText('Editar captura')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar foto' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'catch-1', photoUrl: 'user-1/lubina.jpg' }),
      undefined,
      true
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo subir la foto');
    vi.unstubAllGlobals();
  });

  it('opens the gallery instead of forcing the camera for catch photos', () => {
    const { container } = render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );

    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).not.toBeNull();
    expect(fileInput).not.toHaveAttribute('capture');
    expect(fileInput).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
  });

  it('shows the existing photo when its signed URL arrives after opening edit', () => {
    const initialCatch = {
      id: 'catch-1',
      spotId: 'canido',
      author: 'Alberto',
      species: 'Choco',
      weightKg: 0.3,
      baitOrLure: 'Potera',
      photoUrl: 'user-1/catch-1.jpg',
      caughtAt: '2026-12-23',
      createdAt: '2026-12-23T10:00:00.000Z',
      conditions: {
        tideState: null, waveHeight: null, wavePeriod: null,
        windSpeed: 0, windDirection: 0, pressure: 0,
      },
    } as const;
    const { rerender } = render(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        initialCatch={initialCatch}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );

    expect(screen.getByText('Añadir foto')).toBeInTheDocument();
    rerender(
      <AddCatchModal
        spots={spots}
        defaultSpotId="samil"
        currentConditions={currentConditions}
        initialCatch={initialCatch}
        initialPhotoUrl="https://example.test/choco.jpg"
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );

    expect(screen.getByAltText('Vista previa de la captura')).toHaveAttribute(
      'src',
      'https://example.test/choco.jpg'
    );
    expect(screen.getByText('Sustituir foto')).toBeInTheDocument();
  });
});
