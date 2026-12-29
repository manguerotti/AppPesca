import { Anchor, Fish, MapPin, Mountain, Pencil, ShipWheel, Trash2 } from 'lucide-react';
import type { Spot, SpotType } from '../../types/fishing';

interface MySpotsListProps {
  spots: Spot[];
  selectedSpotId: string;
  spotCatchCounts: Record<string, number>;
  onSelectSpot: (spot: Spot) => void;
  onOpenAddSpot: () => void;
  onEditSpot: (spot: Spot) => void;
  onRequestDeleteSpot: (spot: Spot) => void;
}

const spotTypeLabels: Record<SpotType, string> = {
  beach: 'Playa',
  rock: 'Roca',
  pier: 'Espigón',
  mixed: 'Mixto',
};

const spotTypeIcons: Record<SpotType, typeof MapPin> = {
  beach: ShipWheel,
  rock: Mountain,
  pier: Anchor,
  mixed: Fish,
};

function formatFacingAngle(angle: number): string {
  const normalized = ((angle % 360) + 360) % 360;
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const direction = directions[Math.round(normalized / 45) % 8];
  return `${normalized}° ${direction}`;
}

export function MySpotsList({
  spots,
  selectedSpotId,
  spotCatchCounts,
  onSelectSpot,
  onOpenAddSpot,
  onEditSpot,
  onRequestDeleteSpot,
}: MySpotsListProps) {
  return (
    <section className="mt-4 space-y-3" aria-labelledby="spots-list-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="spots-list-title" className="text-xl font-bold text-white">Mis spots</h2>
        <span className="text-sm text-slate-400">{spots.length} {spots.length === 1 ? 'spot' : 'spots'}</span>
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
            <MapPin className="h-4 w-4" /> Nuevo spot
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {spots.map((spot) => {
            const isSelected = spot.id === selectedSpotId;
            const catchCount = spotCatchCounts[spot.id] ?? 0;
            const SpotIcon = spotTypeIcons[spot.type];

            return (
              <article
                key={spot.id}
                aria-label={`${spot.name}${isSelected ? ' seleccionado' : ''}`}
                data-selected={isSelected ? 'true' : 'false'}
                className={`rounded-2xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-sky-400/80 bg-slate-900/90 shadow-[0_0_0_1px_rgba(56,189,248,0.12)]'
                    : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectSpot(spot)}
                    aria-label={`Seleccionar ${spot.name}`}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-950/70 text-sky-400">
                      <SpotIcon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <h3 className="truncate text-xl font-bold text-white">{spot.name}</h3>
                        {isSelected && <span className="h-2 w-2 shrink-0 rounded-full bg-sky-400" />}
                      </span>
                      <span className="mt-3 flex flex-wrap gap-2 text-sm">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-slate-200">
                          {spot.type === 'pier' ? <Anchor className="h-4 w-4 text-sky-400" /> : <MapPin className="h-4 w-4 text-sky-400" />}
                          {spotTypeLabels[spot.type]}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-slate-200">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-400 text-[8px]">◉</span>
                          {formatFacingAngle(spot.facingAngle)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-slate-200">
                          <Fish className="h-4 w-4 text-sky-400" />
                          {catchCount} {catchCount === 1 ? 'captura' : 'capturas'}
                        </span>
                      </span>
                      {spot.notes && <span className="mt-2 block text-sm italic text-slate-400">{spot.notes}</span>}
                    </span>
                  </button>

                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => onEditSpot(spot)}
                      className="rounded-xl border border-slate-700/80 bg-slate-800/60 p-2.5 text-slate-300 hover:border-sky-500/50 hover:text-sky-400"
                      aria-label={`Editar spot ${spot.name}`}
                    >
                      <Pencil className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteSpot(spot)}
                      className="rounded-xl border border-slate-700/80 bg-slate-800/60 p-2.5 text-slate-300 hover:border-rose-500/50 hover:text-rose-400"
                      aria-label={`Borrar spot ${spot.name}`}
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
