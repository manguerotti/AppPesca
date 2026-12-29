/// <reference types="vite/client" />

import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, WMSTileLayer, Marker, Popup, useMapEvents, ScaleControl, useMap } from 'react-leaflet';
import { Layers, MapPin, Pencil, Plus, Minus, Compass, Maximize, Minimize, Trash2, X } from 'lucide-react';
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
  const [isFullscreen,setIsFullscreen]=useState(false); const [layer, setLayer] = useState<'dark' | 'satellite'>(() => localStorage.getItem('apppesca-map-base') === 'satellite' ? 'satellite' : 'dark');
  const [overlays, setOverlays] = useState<Record<'bathymetry' | 'substrate' | 'temperature', boolean>>(() => { try { return { bathymetry: false, substrate: false, temperature: false, ...JSON.parse(localStorage.getItem('apppesca-map-overlays') ?? '{}') }; } catch { return { bathymetry: false, substrate: false, temperature: false }; } });
  const [layersOpen, setLayersOpen] = useState(false);
  const toggleOverlay = (key: 'bathymetry' | 'substrate' | 'temperature' | 'temperature') => setOverlays((prev) => { const next = { ...prev, [key]: !prev[key] }; localStorage.setItem('apppesca-map-overlays', JSON.stringify(next)); return next; });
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

  const temperatureDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  useEffect(()=>{const h=()=>setIsFullscreen(!!document.fullscreenElement);document.addEventListener('fullscreenchange',h);return()=>document.removeEventListener('fullscreenchange',h);},[]); const activeSpot = spots.find((s) => s.id === selectedSpotId) ?? spots[0];
  const center: [number, number] = activeSpot
    ? [activeSpot.lat, activeSpot.lon]
    : [42.2328, -8.7226]; // Vigo por defecto

  return (
    <>
    <div className="relative h-[58vh] min-h-[360px] max-h-[560px] w-full overflow-hidden rounded-2xl border border-slate-800">
      <button onClick={()=>{if(document.fullscreenElement){document.exitFullscreen();}else{(document.querySelector('.leaflet-container')?.parentElement as HTMLElement)?.requestFullscreen?.();}}} className="absolute bottom-3 right-3 z-[500] rounded-full bg-slate-900/90 px-3 py-2 text-white shadow" aria-label="Pantalla completa">{isFullscreen?<Minimize className="h-5 w-5"/>:<Maximize className="h-5 w-5"/>}</button><MapContainer center={center} zoom={12} zoomControl={false} className="h-full w-full z-0">
        {onMapClick && <MapClickHandler onMapClick={onMapClick} />}<ZoomCapsule /><CompassButton center={center} />
        <ScaleControl position="topleft" imperial={false} metric /><TileLayer key={layer} className={layer==='dark'?'nautical-dark-tiles':''}
            url={LAYERS[layer].url}
            attribution={LAYERS[layer].attribution}
            
        />
        {overlays.bathymetry && <WMSTileLayer url="https://ows.emodnet-bathymetry.eu/wms" layers="emodnet:mean_multicolour" format="image/png" transparent opacity={0.65} attribution="EMODnet Bathymetry" />}
        {overlays.substrate && <WMSTileLayer url="https://drive.emodnet-geology.eu/geoserver/gtk/wms" layers="seabed_substrate_250k" format="image/png" transparent opacity={0.55} attribution="EMODnet Geology" />}

        {overlays.temperature && <TileLayer url={`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GHRSST_L4_MUR_Sea_Surface_Temperature/default/${temperatureDate}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`} attribution="NASA GIBS / GHRSST" opacity={0.55} maxNativeZoom={7} />}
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
      <div className="absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2">
        <button type="button" onClick={() => setLayersOpen((v) => !v)} className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-medium text-white shadow-lg backdrop-blur"><Layers className="h-4 w-4 text-sky-400" />Capas</button>
        {layersOpen && <div className="w-52 rounded-2xl border border-slate-700 bg-slate-950/95 p-3 shadow-2xl backdrop-blur">
          <p className="mb-2 text-xs font-bold text-white">Base</p>
          {(['dark','satellite'] as const).map((id) => <button key={id} type="button" onClick={() => { setLayer(id); localStorage.setItem('apppesca-map-base', id); }} className={`mb-1.5 w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold ${layer === id ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>{id === 'dark' ? '✓ Normal' : '✓ Satélite'}</button>)}
          <p className="mb-2 mt-3 text-xs font-bold text-white">Superpuestas</p>
          {([['bathymetry','Batimetría'],['substrate','Tipo de fondo'],['temperature','Temperatura del agua']] as const).map(([id,label]) => <button key={id} type="button" aria-pressed={overlays[id]} onClick={() => toggleOverlay(id)} className={`mb-1.5 w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold ${overlays[id] ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>{overlays[id] ? '✓ ' : '○ '}{label}</button>)}
        </div>}
        <button type="button" onClick={onOpenAddSpot} className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 shadow-lg hover:bg-sky-400"><Plus className="h-4 w-4" />Nuevo spot</button>
      </div>
      {(overlays.bathymetry || overlays.substrate || overlays.temperature) && (
        <div className="absolute bottom-3 left-3 z-[1000] w-[245px] max-w-[calc(100%-24px)] rounded-2xl border border-slate-700 bg-slate-950/90 p-3 text-[11px] text-slate-200 shadow-2xl backdrop-blur">
          <p className="mb-2 text-xs font-bold text-white">Leyenda</p>
          {overlays.bathymetry && <div className="mb-2"><p className="mb-1 font-semibold">Profundidad</p><div className="flex overflow-hidden rounded"><span className="h-2.5 flex-1 bg-red-500"/><span className="h-2.5 flex-1 bg-orange-400"/><span className="h-2.5 flex-1 bg-yellow-300"/><span className="h-2.5 flex-1 bg-lime-400"/><span className="h-2.5 flex-1 bg-cyan-400"/><span className="h-2.5 flex-1 bg-blue-800"/></div><div className="mt-1 flex justify-between text-slate-400"><span>0 m</span><span>10</span><span>50</span><span>150+</span></div></div>}
          {overlays.substrate && <div className="mb-1"><p className="mb-1.5 font-semibold">Tipo de fondo</p><div className="grid grid-cols-2 gap-x-3 gap-y-1.5">{[['#7f1d1d','Roca'],['#a3a380','Grueso'],['#fde68a','Arena'],['#7dd3fc','Fango'],['#d6a08a','Mixto']].map(([color,label]) => <span key={label} className="flex items-center gap-1.5"><span className="h-3 w-3 shrink-0 rounded-sm border border-white/30" style={{ backgroundColor: color }} />{label}</span>)}</div></div>}
          {overlays.temperature && <div className="mt-2"><p className="mb-1 font-semibold">Temperatura del agua</p><div className="flex overflow-hidden rounded"><span className="h-2 flex-1 bg-blue-700"/><span className="h-2 flex-1 bg-cyan-400"/><span className="h-2 flex-1 bg-yellow-300"/><span className="h-2 flex-1 bg-red-500"/></div><div className="mt-1 flex justify-between text-slate-400"><span>0 °C</span><span>10</span><span>15</span><span>20</span><span>25</span><span>30 °C</span></div></div>}
        </div>
      )}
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
        <div className="grid gap-3">
          {spots.map((spot) => {
            const catchCount = spotCatchCounts[spot.id] ?? 0;
            return (
              <article key={spot.id} className={`rounded-3xl border p-4 ${spot.id===selectedSpotId?"border-cyan-400 bg-cyan-950/40 shadow-[0_0_18px_rgba(34,211,238,.25)]":"border-slate-800 bg-slate-900/70"}`}>
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => onSelectSpot(spot)} className="min-w-0 text-left">
                    <h3 className="truncate font-bold text-white">{spot.name}</h3>
                    <p className="mt-2 flex flex-wrap gap-2 text-xs"><span className="rounded-full border border-slate-700 px-2 py-1 capitalize text-slate-300">⚓ {spot.type}</span><span className="rounded-full border border-slate-700 px-2 py-1 text-slate-300">🧭 {spot.facingAngle}°</span></p>
                    <p className="mt-1 text-xs text-slate-500">
                      🐟 {catchCount} {catchCount === 1 ? 'captura' : 'capturas'}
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
function ZoomCapsule(){const map=useMap();const ref=(el:HTMLDivElement|null)=>{if(el){L.DomEvent.disableClickPropagation(el);L.DomEvent.disableScrollPropagation(el);}};return <div ref={ref} className="absolute left-3 top-3 z-[1000] flex flex-col rounded-full border border-cyan-500/30 bg-slate-900/75 backdrop-blur-md"><button aria-label="Acercar" className="p-2 text-cyan-400" onClick={(e)=>{e.stopPropagation();map.zoomIn()}}><Plus className="h-5 w-5"/></button><button aria-label="Alejar" className="p-2 text-cyan-400" onClick={(e)=>{e.stopPropagation();map.zoomOut()}}><Minus className="h-5 w-5"/></button></div>}
function CompassButton({center}:{center:[number,number]}){const map=useMap();const ref=(el:HTMLButtonElement|null)=>{if(el)L.DomEvent.disableClickPropagation(el);};return <button ref={ref} aria-label="Norte, centrar spot" onClick={(e)=>{e.stopPropagation();map.flyTo(center,map.getZoom(),{animate:true})}} className="absolute bottom-8 left-3 z-[1000] flex h-12 w-12 flex-col items-center justify-center rounded-full border border-cyan-400/40 bg-slate-900/75 text-cyan-400 backdrop-blur-md"><span className="text-[9px] font-black leading-none">N</span><Compass className="h-5 w-5"/></button>}
