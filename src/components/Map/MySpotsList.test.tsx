import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Spot } from '../../types/fishing';
import { MySpotsList } from './MySpotsList';

const spots: Spot[] = [
  {
    id: 'spot-1',
    name: 'Santa Cruz',
    lat: 42.2,
    lon: -8.7,
    type: 'pier',
    facingAngle: 225,
    notes: 'Espigón de Santa Cruz',
  },
  {
    id: 'spot-2',
    name: 'Etea',
    lat: 42.22,
    lon: -8.75,
    type: 'pier',
    facingAngle: 315,
  },
];

function renderList(overrides: Partial<React.ComponentProps<typeof MySpotsList>> = {}) {
  const props: React.ComponentProps<typeof MySpotsList> = {
    spots,
    selectedSpotId: 'spot-1',
    spotCatchCounts: { 'spot-1': 3, 'spot-2': 2 },
    onSelectSpot: vi.fn(),
    onOpenAddSpot: vi.fn(),
    onEditSpot: vi.fn(),
    onRequestDeleteSpot: vi.fn(),
    ...overrides,
  };

  render(<MySpotsList {...props} />);
  return props;
}

describe('MySpotsList', () => {
  it('shows the mock-style spot information and the selected state', () => {
    renderList();

    expect(screen.getByRole('heading', { name: 'Mis spots' })).toBeInTheDocument();
    expect(screen.getByText('2 spots')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Santa Cruz' })).toBeInTheDocument();
    expect(screen.getAllByText('Espigón')).toHaveLength(2);
    expect(screen.getByText('225° SO')).toBeInTheDocument();
    expect(screen.getByText('3 capturas')).toBeInTheDocument();
    expect(screen.getByText('Espigón de Santa Cruz')).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Santa Cruz seleccionado' })).toHaveAttribute('data-selected', 'true');
  });

  it('selects a spot and exposes edit and delete actions', async () => {
    const user = userEvent.setup();
    const props = renderList();

    await user.click(screen.getByRole('button', { name: 'Seleccionar Santa Cruz' }));
    await user.click(screen.getByRole('button', { name: 'Editar spot Santa Cruz' }));
    await user.click(screen.getByRole('button', { name: 'Borrar spot Santa Cruz' }));

    expect(props.onSelectSpot).toHaveBeenCalledWith(spots[0]);
    expect(props.onEditSpot).toHaveBeenCalledWith(spots[0]);
    expect(props.onRequestDeleteSpot).toHaveBeenCalledWith(spots[0]);
  });

  it('shows a zero-capture state', () => {
    renderList({ spots: [spots[1]], spotCatchCounts: { 'spot-2': 0 } });

    expect(screen.getByText('0 capturas')).toBeInTheDocument();
  });

  it('offers creating the first spot in the empty state', async () => {
    const user = userEvent.setup();
    const props = renderList({ spots: [], selectedSpotId: '', spotCatchCounts: {} });

    expect(screen.getByText('Todavía no tienes spots')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Nuevo spot' }));
    expect(props.onOpenAddSpot).toHaveBeenCalledOnce();
  });
});
