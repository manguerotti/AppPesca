import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Spot } from '../../types/fishing';
import { SpotsMap } from './SpotsMap';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  WMSTileLayer: () => null,
  Marker: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ScaleControl: () => null,
  useMap: () => ({ zoomIn: vi.fn(), zoomOut: vi.fn(), flyTo: vi.fn(), getZoom: () => 12 }),
  useMapEvents: () => null,
}));

vi.mock('leaflet', () => ({
  default: {
    icon: () => ({}),
    DomEvent: {
      disableClickPropagation: vi.fn(),
      disableScrollPropagation: vi.fn(),
    },
  },
}));

const spots: Spot[] = [
  { id: 'spot-1', name: 'Playa de Samil', lat: 42.2, lon: -8.7, type: 'beach', facingAngle: 290 },
  { id: 'spot-2', name: 'Espigón de Bouzas', lat: 42.22, lon: -8.75, type: 'pier', facingAngle: 330 },
];

function renderMap(overrides: Partial<React.ComponentProps<typeof SpotsMap>> = {}) {
  const props: React.ComponentProps<typeof SpotsMap> = {
    spots,
    selectedSpotId: 'spot-1',
    onSelectSpot: vi.fn(),
    onOpenAddSpot: vi.fn(),
    onDeleteSpot: vi.fn().mockResolvedValue(undefined),
    onEditSpot: vi.fn(),
    spotCatchCounts: { 'spot-1': 0, 'spot-2': 2 },
    ...overrides,
  };
  render(<SpotsMap {...props} />);
  return props;
}

describe('SpotsMap spot deletion', () => {
  it('asks for confirmation and deletes the named spot', async () => {
    const user = userEvent.setup();
    const props = renderMap();

    await user.click(screen.getByRole('button', { name: 'Borrar spot Playa de Samil' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('¿Borrar este spot?');
    expect(screen.getByRole('dialog')).toHaveTextContent('Playa de Samil');

    await user.click(screen.getByRole('button', { name: 'Borrar' }));
    expect(props.onDeleteSpot).toHaveBeenCalledWith(spots[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not delete when confirmation is cancelled', async () => {
    const user = userEvent.setup();
    const props = renderMap();

    await user.click(screen.getByRole('button', { name: 'Borrar spot Playa de Samil' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(props.onDeleteSpot).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('blocks deletion when the spot has catches', async () => {
    const user = userEvent.setup();
    const props = renderMap();

    await user.click(screen.getByRole('button', { name: 'Borrar spot Espigón de Bouzas' }));

    expect(screen.getByRole('dialog')).toHaveTextContent('tiene 2 capturas asociadas');
    expect(screen.queryByRole('button', { name: 'Borrar' })).not.toBeInTheDocument();
    expect(props.onDeleteSpot).not.toHaveBeenCalled();
  });

  it('keeps the spot and shows an error when deletion fails', async () => {
    const user = userEvent.setup();
    renderMap({ onDeleteSpot: vi.fn().mockRejectedValue(new Error('Sin conexión')) });

    await user.click(screen.getByRole('button', { name: 'Borrar spot Playa de Samil' }));
    await user.click(screen.getByRole('button', { name: 'Borrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows an empty state and offers to create a spot', async () => {
    const user = userEvent.setup();
    const props = renderMap({ spots: [], selectedSpotId: '', spotCatchCounts: {} });

    expect(screen.getByText('Todavía no tienes spots')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Nuevo spot' })[1]);
    expect(props.onOpenAddSpot).toHaveBeenCalledOnce();
  });

  it('offers editing each spot', async () => {
    const user = userEvent.setup();
    const props = renderMap();
    await user.click(screen.getByRole('button', { name: 'Editar spot Playa de Samil' }));
    expect(props.onEditSpot).toHaveBeenCalledWith(spots[0]);
  });
});
