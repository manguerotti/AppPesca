import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AddSpotModal } from './AddSpotModal';

describe('AddSpotModal', () => {
  beforeEach(() => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000022');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves a trimmed spot with type, coordinates, orientation and notes', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(<AddSpotModal onClose={onClose} onSave={onSave} />);

    await user.type(screen.getByPlaceholderText(/Nombre/), '  Cala de las Rocas  ');
    await user.selectOptions(screen.getByRole('combobox'), 'rock');
    await user.click(screen.getByRole('button', { name: /NO/ }));
    await user.clear(screen.getByPlaceholderText('Latitud'));
    await user.type(screen.getByPlaceholderText('Latitud'), '42.123456');
    await user.clear(screen.getByPlaceholderText('Longitud'));
    await user.type(screen.getByPlaceholderText('Longitud'), '-8.654321');
    await user.type(screen.getByPlaceholderText(/Notas/), '  Mejor con marea subiendo  ');
    await user.click(screen.getByRole('button', { name: 'Guardar spot' }));

    expect(onSave).toHaveBeenCalledWith({
      id: '00000000-0000-4000-8000-000000000022',
      name: 'Cala de las Rocas',
      type: 'rock',
      lat: 42.123456,
      lon: -8.654321,
      facingAngle: 315,
      notes: 'Mejor con marea subiendo',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('prefills coordinates from a map click and uses beach/west defaults', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(
      <AddSpotModal
        onClose={vi.fn()}
        onSave={onSave}
        initialLat={42.123456}
        initialLon={-8.654321}
      />
    );

    expect(screen.getByPlaceholderText('Latitud')).toHaveValue(42.1235);
    expect(screen.getByPlaceholderText('Longitud')).toHaveValue(-8.6543);
    await user.type(screen.getByPlaceholderText(/Nombre/), 'Nuevo pesquero');
    await user.click(screen.getByRole('button', { name: 'Guardar spot' }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'beach',
        lat: 42.1235,
        lon: -8.6543,
        facingAngle: 270,
        notes: undefined,
      })
    );
  });

  it('does not save a name containing only spaces', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(<AddSpotModal onClose={onClose} onSave={onSave} />);

    await user.type(screen.getByPlaceholderText(/Nombre/), '   ');
    await user.click(screen.getByRole('button', { name: 'Guardar spot' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes without saving from the close button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(<AddSpotModal onClose={onClose} onSave={vi.fn()} />);

    const closeButton = container.querySelector('button[type="button"]');
    expect(closeButton).not.toBeNull();
    await user.click(closeButton as HTMLButtonElement);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
