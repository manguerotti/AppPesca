/// <reference types="vite/client" />

import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, ScaleControl } from 'react-leaflet';
import { Layers, Plus } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Spot } from '../../types/fishing';

const markerIcon = L.icon({
  iconUrl: '/marker-pesca.png',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

interface SpotsMapProps {
  spots: Spot[];
  selectedSpotId: string;
  onSelectSpot: (spot: Spot) => void;
  onOpenAddSpot: () => void;
  onMapClick?: (lat: number, lon: number) => void;
}

const LAYERS = {
  dark: {
    name: 'Mapa',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    name: 'Satélite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

export function SpotsMap({
  spots,
  selectedSpotId,
  onSelectSpot,
  onOpenAddSpot,
  onMapClick,
}: SpotsMapProps) {
  const [layer, setLayer] = useState<'dark' | 'satellite'>('dark');

  const activeSpot = spots.find((s) => s.id === selectedSpotId) ?? spots[0];
  const center: [number, number] = activeSpot
    ? [activeSpot.lat, activeSpot.lon]
    : [42.2328, -8.7226]; // Vigo por defecto

  return (
    <div className="relative h-[calc(100vh-140px)] min-h-[420px] w-full overflow-hidden rounded-2xl border border-slate-800">
      <><div className="absolute bottom-3 left-3 z-[500] flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/90 text-white shadow" aria-label="Norte"><span className="text-xs font-black"><span className="text-red-400">▲</span><br/>N</span></div><MapContainer center={center} zoom={12} className="h-full w-full z-0">
        {onMapClick && <MapClickHandler onMapClick={onMapClick} />}
        <ScaleControl position="topleft" imperial={false} /><TileLayer
            url={LAYERS[layer].url}
            attribution={LAYERS[layer].attribution}
            className={layer === 'dark' ? 'dark-map-tiles' : ''}
        />

        {spots.map((spot) => (
          <Marker
            key={spot.id}
            position={[spot.lat, spot.lon]}
            icon={markerIcon}
            eventHandlers={{
              click: () => onSelectSpot(spot),
            }}
          >
            <Popup>
              <div className="text-slate-900">
                <p className="font-bold">{spot.name}</p>
                <p className="text-xs capitalize">
                  {spot.type} · Mira a {spot.facingAngle}°
                </p>
                {spot.notes && <p className="mt-1 text-xs italic">{spot.notes}</p>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Controles flotantes */}
      <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setLayer((l) => (l === 'dark' ? 'satellite' : 'dark'))}
          className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-medium text-white shadow-lg backdrop-blur"
        >
          <Layers className="h-4 w-4 text-sky-400" />
          {layer === 'dark' ? 'Satélite' : 'Mapa'}
        </button>

        <button
          type="button"
          onClick={onOpenAddSpot}
          className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 shadow-lg hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" />
          Nuevo spot
        </button>
      </div>
    </div>
  );
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  useMapEvents({
    click: (e: any) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}