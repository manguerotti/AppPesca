/// <reference types="vite/client" />

import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { Layers, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Spot } from '../../types/fishing';
import { getSpotDeletionBlockMessage } from '../../lib/spot-deletion';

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
  onDeleteSpot: (spot: Spot) => Promise<void>;
  onEditSpot: (spot: Spot) => void;
  spotCatchCounts: Record<string, number>;
  onMapClick?: (lat: number, lon: number) => void;
}

const LAYERS = {
  dark: {
    name: 'Mapa',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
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
  onDeleteSpot,
  onEditSpot,
  spotCatchCounts,
  onMapClick,
}: SpotsMapProps) {
  const [layer, setLayer] = useState<'dark' | 'satellite'>('dark');
  const [confirming, setConfirming] = useState<Spot>();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const confirmingCatchCount = confirming ? spotCatchCounts[confirming.id] ?? 0 : 0;

  const confirmDelete = async () => {
    if (!confirming || confirmingCatchCount > 0) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDeleteSpot(confirming);
      setConfirming(undefined);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'No se pudo borrar el spot.');
    } finally {
      setDeleting(false);
    }
  };

  const activeSpot = spots.find((s) => s.id === selectedSpotId) ?? spots[0];
  const center: [number, number] = activeSpot
    ? [activeSpot.lat, activeSpot.lon]
    : [42.2328, -8.7226]; // Vigo por defecto

  return (
    <>
    <div className="relative h-[calc(100vh-140px)] min-h-[420px] w-full overflow-hidden rounded-2xl border border-slate-800">
      <MapContainer center={center} zoom={12} className="h-full w-full z-0">
        {onMapClick && <MapClickHandler onMapClick={onMapClick} />}
        <TileLayer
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

    <section className="mt-4 space-y-3" aria-labelledby="spots-list-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="spots-list-title" className="text-base font-bold text-white">Mis spots</h2>
        <span className="text-xs text-slate-400">{spots.length} {spots.length === 1 ? 'spot' : 'spots'}</span>
      </div>

      {spots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center">
          <MapPin className="mx-auto h-6 w-6 text-sky-400" />
          <p className="mt-3 text-sm font-medium text-white">Todavía no tienes spots</p>
          <p className="mt-1 text-sm text-slate-400">Crea tu primer spot para ver su previsión de pesca.</p>
          <button
            type="button"
            onClick={onOpenAddSpot}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" /> Nuevo spot
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {spots.map((spot) => {
            const catchCount = spotCatchCounts[spot.id] ?? 0;
            return (
              <article key={spot.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => onSelectSpot(spot)} className="min-w-0 text-left">
                    <h3 className="truncate font-bold text-white">{spot.name}</h3>
                    <p className="mt-1 text-xs capitalize text-slate-400">
                      {spot.type} · Mira a {spot.facingAngle}°
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {catchCount} {catchCount === 1 ? 'captura asociada' : 'capturas asociadas'}
                    </p>
                  </button>
                  <div className="flex shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditSpot(spot)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-sky-500/10 hover:text-sky-400"
                    aria-label={`Editar spot ${spot.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDeleteError(''); setConfirming(spot); }}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label={`Borrar spot ${spot.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  </div>
                </div>
                {spot.notes && <p className="mt-2 text-xs italic text-slate-400">{spot.notes}</p>}
              </article>
            );
          })}
        </div>
      )}
    </section>

    {confirming && (
      <div className="fixed inset-0 z-[2100] flex items-center justify-center bg-black/70 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5" role="dialog" aria-modal="true" aria-labelledby="delete-spot-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="delete-spot-title" className="font-bold text-white">
                {confirmingCatchCount > 0 ? 'No se puede borrar este spot' : '¿Borrar este spot?'}
              </h2>
              <p className="mt-2 text-sm text-slate-300">{confirming.name}</p>
            </div>
            <button type="button" onClick={() => setConfirming(undefined)} className="text-slate-400 hover:text-white" aria-label="Cerrar">
              <X className="h-5 w-5" />
            </button>
          </div>

          {confirmingCatchCount > 0 ? (
            <p className="mt-3 text-sm text-amber-200">{getSpotDeletionBlockMessage(confirmingCatchCount)}</p>
          ) : (
            <p className="mt-3 text-sm text-slate-400">Esta acción no se puede deshacer.</p>
          )}
          {deleteError && <p role="alert" className="mt-3 text-sm text-rose-400">{deleteError}</p>}

          <div className="mt-5 flex gap-3">
            <button type="button" disabled={deleting} onClick={() => setConfirming(undefined)} className="flex-1 rounded-xl border border-slate-700 py-2.5 text-slate-200">
              {confirmingCatchCount > 0 ? 'Entendido' : 'Cancelar'}
            </button>
            {confirmingCatchCount === 0 && (
              <button type="button" disabled={deleting} onClick={confirmDelete} className="flex-1 rounded-xl bg-rose-500 py-2.5 font-semibold text-white disabled:opacity-60">
                {deleting ? 'Borrando...' : 'Borrar'}
              </button>
            )}
          </div>
        </div>
      </div>
    )}
    </>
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