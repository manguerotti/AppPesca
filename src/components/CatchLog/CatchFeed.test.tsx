import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatchLog, Spot } from '../../types/fishing';
import { CatchFeed } from './CatchFeed';

const storageMocks = vi.hoisted(() => ({ createSignedUrl: vi.fn() }));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    storage: {
      from: () => ({ createSignedUrl: storageMocks.createSignedUrl }),
    },
    from: () => ({ select: () => ({ eq: () => Promise.resolve({ data: [], count: 0 }) }) }),
  },
}));

const spots: Spot[] = [
  { id: 'samil', name: 'Samil', lat: 42.2098, lon: -8.7785, type: 'beach', facingAngle: 290 },
];

function catchLog(overrides: Partial<CatchLog> = {}): CatchLog {
  return {
    id: 'catch-1',
    spotId: 'samil',
    author: 'Alberto',
    species: 'Lubina',
    weightKg: 1.25,
    baitOrLure: 'Minnow blanco',
    caughtAt: '2026-04-11',
    createdAt: '2026-04-11T10:30:00.000Z',
    conditions: {
      tideState: 'rising',
      waveHeight: 0.84,
      wavePeriod: 8,
      windSpeed: 12.6,
      windDirection: 250,
      pressure: 1015.4,
    },
    ...overrides,
  };
}

describe('CatchFeed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storageMocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: '' }, error: null });
  });

  it('shows the empty state and opens the add-catch flow', async () => {
    const user = userEvent.setup();
    const onOpenAddCatch = vi.fn();
    render(<CatchFeed catches={[]} spots={spots} onOpenAddCatch={onOpenAddCatch} currentUserId="user-1" onDeleteCatch={vi.fn()} onEditCatch={vi.fn()} />);

    expect(screen.getByText('Todavía no hay capturas registradas. ¡Sube la primera!')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Registrar captura' }));

    expect(onOpenAddCatch).toHaveBeenCalledTimes(1);
  });

  it('renders catch details, spot, weight and saved conditions', () => {
    render(<CatchFeed catches={[catchLog()]} spots={spots} onOpenAddCatch={vi.fn()} currentUserId="user-1" onDeleteCatch={vi.fn()} onEditCatch={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Lubina' })).toBeInTheDocument();
    expect(screen.getByText('Samil · por Alberto')).toBeInTheDocument();
    expect(screen.getByText('1.25 kg')).toBeInTheDocument();
    expect(screen.getAllByText('Minnow blanco').length).toBeGreaterThan(0);
    expect(screen.getByText('13 km/h')).toBeInTheDocument();
    expect(screen.getByText('0.8 m')).toBeInTheDocument();
    expect(screen.getByText('1015 hPa')).toBeInTheDocument();
  });

  it('handles unknown spots, missing weight and missing wave height', () => {
    render(
      <CatchFeed
        catches={[
          catchLog({
            spotId: 'deleted-spot',
            weightKg: undefined,
            conditions: {
              tideState: null,
              waveHeight: null,
              wavePeriod: null,
              windSpeed: 4,
              windDirection: 90,
              pressure: 1020,
            },
          }),
        ]}
        spots={spots}
        onOpenAddCatch={vi.fn()}
        currentUserId="user-1"
        onDeleteCatch={vi.fn()}
        onEditCatch={vi.fn()}
      />
    );

    expect(screen.getByText('Spot desconocido · por Alberto')).toBeInTheDocument();
    expect(screen.queryByText(/kg$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/ m$/)).not.toBeInTheDocument();
  });

  it('renders multiple catches', () => {
    render(
      <CatchFeed
        catches={[
          catchLog(),
          catchLog({ id: 'catch-2', species: 'Sargo', author: 'Ana', weightKg: 0.6 }),
        ]}
        spots={spots}
        onOpenAddCatch={vi.fn()}
        currentUserId="user-1"
        onDeleteCatch={vi.fn()}
        onEditCatch={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'Lubina' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sargo' })).toBeInTheDocument();
    expect(screen.getByText('Samil · por Ana')).toBeInTheDocument();
  });

  it('loads signed photo only on tap, edits and deletes an owned catch after confirmation', async () => {
    const user = userEvent.setup();
    const onDeleteCatch = vi.fn().mockResolvedValue(undefined);
    const onEditCatch = vi.fn();
    storageMocks.createSignedUrl.mockResolvedValue({
      data: { signedUrl: 'https://example.test/lubina.jpg' },
      error: null,
    });
    const item = catchLog({ photoUrl: 'user-1/lubina.jpg' });
    render(
      <CatchFeed
        catches={[item]}
        spots={spots}
        onOpenAddCatch={vi.fn()}
        currentUserId="user-1"
        onDeleteCatch={onDeleteCatch}
        onEditCatch={onEditCatch}
      />
    );

    expect(storageMocks.createSignedUrl).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Ver foto' }));
    expect(await screen.findByAltText('Captura de Lubina')).toHaveAttribute(
      'src',
      'https://example.test/lubina.jpg'
    );
    await user.click(screen.getByRole('button', { name: 'Editar captura de Lubina' }));
    expect(onEditCatch).toHaveBeenCalledWith(item);

    await user.click(screen.getByRole('button', { name: 'Borrar captura de Lubina' }));
    expect(screen.getByText('¿Borrar esta captura?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onDeleteCatch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Borrar captura de Lubina' }));
    await user.click(screen.getByRole('button', { name: 'Borrar' }));
    expect(onDeleteCatch).toHaveBeenCalledWith('catch-1');
    expect(screen.queryByText('¿Borrar esta captura?')).not.toBeInTheDocument();
  });

  it('keeps the confirmation open and shows delete errors', async () => {
    const user = userEvent.setup();
    const onDeleteCatch = vi.fn().mockRejectedValue(new Error('Sin permiso'));
    render(
      <CatchFeed
        catches={[catchLog({ caughtAt: '2026-04-10' })]}
        spots={spots}
        onOpenAddCatch={vi.fn()}
        currentUserId="user-1"
        onDeleteCatch={onDeleteCatch}
        onEditCatch={vi.fn()}
      />
    );

    expect(screen.getByText('Sin condiciones meteorológicas actuales')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Borrar captura de Lubina' }));
    await user.click(screen.getByRole('button', { name: 'Borrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin permiso');
    expect(screen.getByText('¿Borrar esta captura?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByText('¿Borrar esta captura?')).not.toBeInTheDocument();
  });
});
