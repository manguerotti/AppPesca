import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Spot } from '../../types/fishing';

const leafletMocks = vi.hoisted(() => ({
  icon: vi.fn((options: unknown) => ({ options })),
  mapClickHandler: null as null | ((event: { latlng: { lat: number; lng: number } }) => void),
}));

vi.mock('leaflet/dist/leaflet.css', () => ({}));
vi.mock('leaflet', () => ({
  default: { icon: leafletMocks.icon },
}));
vi.mock('react-leaflet', async () => {
  const React = await import('react');

  return {
    MapContainer: ({
      center,
      zoom,
      children,
    }: {
      center: [number, number];
      zoom: number;
      children: React.ReactNode;
    }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'map',
          'data-center': center.join(','),
          'data-zoom': zoom,
        },
        children
      ),
    TileLayer: ({ url, attribution, className }: { url: string; attribution: string; className?: string }) =>
      React.createElement('div', {
        'data-testid': 'tile-layer',
        'data-url': url,
        'data-attribution': attribution,
        className,
      }),
    Marker: ({
      position,
      eventHandlers,
      children,
    }: {
      position: [number, number];
      eventHandlers: { click: () => void };
      children: React.ReactNode;
    }) =>
      React.createElement(
        'button',
        {
          type: 'button',
          'aria-label': `Marcador ${position.join(',')}`,
          onClick: eventHandlers.click,
        },
        children
      ),
    Popup: ({ children }: { children: React.ReactNode }) =>
      React.createElement('div', { 'data-testid': 'popup' }, children),
    useMapEvents: (handlers: {
      click: (event: { latlng: { lat: number; lng: number } }) => void;
    }) => {
      leafletMocks.mapClickHandler = handlers.click;
      return null;
    },
  };
});

import { SpotsMap } from './SpotsMap';

const spots: Spot[] = [
  {
    id: 'samil',
    name: 'Samil',
    lat: 42.2098,
    lon: -8.7785,
    type: 'beach',
    facingAngle: 290,
    notes: 'Mejor al amanecer',
  },
  {
    id: 'canido',
    name: 'Canido',
    lat: 42.2,
    lon: -8.79,
    type: 'rock',
    facingAngle: 270,
  },
];

describe('SpotsMap', () => {
  beforeEach(() => {
    leafletMocks.mapClickHandler = null;
  });

  it('centres on Vigo and renders no markers when there are no spots', () => {
    render(
      <SpotsMap spots={[]} selectedSpotId="" onSelectSpot={vi.fn()} onOpenAddSpot={vi.fn()} />
    );

    expect(screen.getByTestId('map')).toHaveAttribute('data-center', '42.2328,-8.7226');
    expect(screen.getByTestId('map')).toHaveAttribute('data-zoom', '12');
    expect(screen.queryByRole('button', { name: /Marcador/ })).not.toBeInTheDocument();
    expect(leafletMocks.mapClickHandler).toBeNull();
  });

  it('centres on the selected spot, renders popups and reports marker selection', async () => {
    const user = userEvent.setup();
    const onSelectSpot = vi.fn();
    render(
      <SpotsMap
        spots={spots}
        selectedSpotId="canido"
        onSelectSpot={onSelectSpot}
        onOpenAddSpot={vi.fn()}
      />
    );

    expect(screen.getByTestId('map')).toHaveAttribute('data-center', '42.2,-8.79');
    expect(screen.getByText('Samil')).toBeInTheDocument();
    expect(screen.getByText(/beach · Mira a 290°/i)).toBeInTheDocument();
    expect(screen.getByText('Mejor al amanecer')).toBeInTheDocument();
    expect(screen.getByText('Canido')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Marcador 42.2098,-8.7785' }));

    expect(onSelectSpot).toHaveBeenCalledWith(spots[0]);
  });

  it('falls back to the first spot when the selected id is unknown', () => {
    render(
      <SpotsMap
        spots={spots}
        selectedSpotId="missing"
        onSelectSpot={vi.fn()}
        onOpenAddSpot={vi.fn()}
      />
    );

    expect(screen.getByTestId('map')).toHaveAttribute('data-center', '42.2098,-8.7785');
  });

  it('toggles between street and satellite layers', async () => {
    const user = userEvent.setup();
    render(
      <SpotsMap spots={spots} selectedSpotId="samil" onSelectSpot={vi.fn()} onOpenAddSpot={vi.fn()} />
    );

    expect(screen.getByTestId('tile-layer')).toHaveAttribute(
      'data-url',
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
    );
    expect(screen.getByTestId('tile-layer')).toHaveClass('dark-map-tiles');

    await user.click(screen.getByRole('button', { name: 'Satélite' }));

    expect(screen.getByTestId('tile-layer')).toHaveAttribute(
      'data-url',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    );
    expect(screen.getByTestId('tile-layer')).not.toHaveClass('dark-map-tiles');
    expect(screen.getByRole('button', { name: 'Mapa' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mapa' }));
    expect(screen.getByRole('button', { name: 'Satélite' })).toBeInTheDocument();
  });

  it('opens the add-spot flow and forwards map clicks', async () => {
    const user = userEvent.setup();
    const onOpenAddSpot = vi.fn();
    const onMapClick = vi.fn();
    render(
      <SpotsMap
        spots={spots}
        selectedSpotId="samil"
        onSelectSpot={vi.fn()}
        onOpenAddSpot={onOpenAddSpot}
        onMapClick={onMapClick}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Nuevo spot' }));
    expect(onOpenAddSpot).toHaveBeenCalledTimes(1);

    expect(leafletMocks.mapClickHandler).not.toBeNull();
    leafletMocks.mapClickHandler?.({ latlng: { lat: 42.123, lng: -8.456 } });
    expect(onMapClick).toHaveBeenCalledWith(42.123, -8.456);
  });
});
