import { Fish, Plus, Wind, Waves } from 'lucide-react';
import type { CatchLog, Spot } from '../../types/fishing';

interface CatchFeedProps {
  catches: CatchLog[];
  spots: Spot[];
  onOpenAddCatch: () => void;
}

export function CatchFeed({ catches, spots, onOpenAddCatch }: CatchFeedProps) {
  const getSpotName = (spotId: string) =>
    spots.find((s) => s.id === spotId)?.name ?? 'Spot desconocido';

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Diario de capturas</h1>
        <button
          type="button"
          onClick={onOpenAddCatch}
          className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" />
          Registrar captura
        </button>
      </div>

      {catches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          Todavía no hay capturas registradas. ¡Sube la primera!
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {catches.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 font-bold text-white">
                    <Fish className="h-4 w-4 text-emerald-400" />
                    {item.species}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {getSpotName(item.spotId)} · por {item.author}
                  </p>
                </div>
                {item.weightKg && (
                  <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white">
                    {item.weightKg} kg
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs text-slate-300">
                Cebo/señuelo: <span className="font-medium text-white">{item.baitOrLure}</span>
              </p>

              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1 rounded-lg bg-slate-800/70 px-2 py-1">
                  <Wind className="h-3 w-3 text-sky-400" />
                  {item.conditions.windSpeed.toFixed(0)} km/h
                </span>
                <span className="flex items-center gap-1 rounded-lg bg-slate-800/70 px-2 py-1">
                  <Waves className="h-3 w-3 text-cyan-400" />
                  {item.conditions.waveHeight?.toFixed(1) ?? '--'} m
                </span>
                <span className="rounded-lg bg-slate-800/70 px-2 py-1">
                  {item.conditions.pressure.toFixed(0)} hPa
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}