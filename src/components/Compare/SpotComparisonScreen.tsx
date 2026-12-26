import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Compass, Loader2 } from 'lucide-react';
import { fetchMarineForecast } from '../../api/marine';
import { fetchWeatherForecast } from '../../api/openMeteo';
import { fetchTidesRange } from '../../api/tides';
import { getLocalDateKey } from '../../lib/forecast-selection';
import { compareSpots, type SpotForecastData } from '../../lib/spot-comparison';
import type { Spot } from '../../types/fishing';

interface SpotComparisonScreenProps {
  spots: Spot[];
  onBack: () => void;
  onSelectSpot: (spot: Spot, timeKey: string) => void;
}

const MEDALS = ['🥇', '🥈', '🥉'];
const SPOT_TYPE_LABEL: Record<Spot['type'], string> = {
  beach: 'Playa',
  rock: 'Roca',
  pier: 'Espigón',
  mixed: 'Mixto',
};

function dateKeyPlus(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
}

function dayLabel(dateKey: string, index: number): string {
  if (index === 0) return 'Hoy';
  if (index === 1) return 'Mañana';
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'short' });
}

export function SpotComparisonScreen({ spots, onBack, onSelectSpot }: SpotComparisonScreenProps) {
  const days = useMemo(() => [0, 1, 2].map(dateKeyPlus), []);
  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [selectedHour, setSelectedHour] = useState(() => new Date().getHours());
  const [data, setData] = useState<SpotForecastData[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedSpots, setFailedSpots] = useState<string[]>([]);
  const timeKey = `${selectedDay}T${String(selectedHour).padStart(2, '0')}:00`;
  const comparisons = useMemo(() => compareSpots(data, timeKey), [data, timeKey]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailedSpots([]);

    async function loadSpot(spot: Spot): Promise<SpotForecastData> {
      const [weather, marine, tides] = await Promise.all([
        fetchWeatherForecast(spot.lat, spot.lon, 3, controller.signal),
        fetchMarineForecast(spot.lat, spot.lon, 3, controller.signal),
        fetchTidesRange(spot.lat, spot.lon, days[0], controller.signal).catch(() => null),
      ]);
      return { spot, weather, marine, tides };
    }

    Promise.allSettled(spots.map(loadSpot)).then((results) => {
      if (controller.signal.aborted) return;
      setData(results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []));
      setFailedSpots(results.flatMap((result, index) =>
        result.status === 'rejected' ? [spots[index].name] : []
      ));
      setLoading(false);
    });

    return () => controller.abort();
  }, [spots, days]);

  return (
    <section className="space-y-4">
      <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm text-sky-300">
        <ArrowLeft className="h-4 w-4" /> Volver
      </button>
      <header>
        <h1 className="flex items-center gap-2 text-xl font-bold text-white">
          <Compass className="h-6 w-6 text-sky-400" />
          ¿Dónde voy hoy?
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Tus spots ordenados por índice para el mismo día y hora.
        </p>
      </header>

      <div className="grid grid-cols-3 gap-2">
        {days.map((day, index) => (
          <button
            key={day}
            type="button"
            onClick={() => setSelectedDay(day)}
            className={`rounded-xl border px-3 py-2 text-sm font-semibold ${
              selectedDay === day
                ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            {dayLabel(day, index)}
          </button>
        ))}
      </div>

      <label className="block text-xs text-slate-400">
        Hora
        <select
          value={selectedHour}
          onChange={(event) => setSelectedHour(Number(event.target.value))}
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white"
        >
          {Array.from({ length: 24 }, (_, hour) => (
            <option key={hour} value={hour}>
              {String(hour).padStart(2, '0')}:00
            </option>
          ))}
        </select>
      </label>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-8 text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Comparando tus spots...
        </div>
      ) : comparisons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          No se pudo calcular la comparación para esta hora.
        </div>
      ) : (
        <ol className="space-y-2">
          {comparisons.map(({ spot, score }, index) => (
            <li key={spot.id}>
              <button
                type="button"
                onClick={() => onSelectSpot(spot, timeKey)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${
                  score.safetyWarning
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : index === 0
                      ? 'border-sky-500 bg-sky-500/15'
                      : 'border-slate-800 bg-slate-900'
                }`}
              >
                <span className="w-9 shrink-0 text-center text-lg font-bold text-white">
                  {score.safetyWarning ? <AlertTriangle className="mx-auto h-5 w-5 text-amber-400" /> : MEDALS[index] ?? `${index + 1}.`}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-white">{spot.name}</span>
                  <span className="block truncate text-xs text-slate-400">
                    {SPOT_TYPE_LABEL[spot.type]} · Confianza {score.confidence}%
                    {score.reasons.length > 0 ? ` · ${score.reasons.join(' · ')}` : ''}
                  </span>
                  {score.safetyWarning && (
                    <span className="mt-1 block text-xs text-amber-200">{score.safetyWarning}</span>
                  )}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-2xl font-bold text-white">{score.total}</span>
                  <span className="block text-xs text-sky-300">{score.label}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}

      {failedSpots.length > 0 && (
        <p className="text-xs text-amber-300">
          No se pudo cargar la previsión de: {failedSpots.join(', ')}.
        </p>
      )}
    </section>
  );
}
