import { useState } from 'react';
import { X } from 'lucide-react';
import type { CatchLog, ForecastHour, Spot } from '../../types/fishing';

interface AddCatchModalProps {
  spots: Spot[];
  defaultSpotId: string;
  currentConditions: ForecastHour;
  onClose: () => void;
  onSave: (entry: CatchLog) => void;
}

export function AddCatchModal({
  spots,
  defaultSpotId,
  currentConditions,
  onClose,
  onSave,
}: AddCatchModalProps) {
  const [spotId, setSpotId] = useState(defaultSpotId);
  const [author, setAuthor] = useState('');
  const [species, setSpecies] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [baitOrLure, setBaitOrLure] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!species.trim() || !baitOrLure.trim()) return;

    onSave({
      id: crypto.randomUUID(),
      spotId,
      author: author.trim() || 'Anónimo',
      species: species.trim(),
      weightKg: weightKg ? parseFloat(weightKg) : undefined,
      baitOrLure: baitOrLure.trim(),
      createdAt: new Date().toISOString(),
      conditions: {
        tideState: currentConditions.tideState,
        waveHeight: currentConditions.waveHeight,
        wavePeriod: currentConditions.wavePeriod,
        windSpeed: currentConditions.windSpeed,
        windDirection: currentConditions.windDirection,
        pressure: currentConditions.pressure,
      },
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 text-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Registrar captura</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <select
          value={spotId}
          onChange={(e) => setSpotId(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white"
        >
          {spots.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          required
          placeholder="Especie (ej. Lubina, Sargo, Dorada)"
          value={species}
          onChange={(e) => setSpecies(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-sky-500"
        />

        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Tu nombre"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
          />
          <input
            type="number"
            step="0.01"
            placeholder="Peso (kg)"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
          />
        </div>

        <input
          type="text"
          required
          placeholder="Cebo o señuelo (ej. Coreano, Minnow blanco)"
          value={baitOrLure}
          onChange={(e) => setBaitOrLure(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
        />

        <p className="text-[11px] text-slate-400">
          Se guardará automáticamente la meteo actual: {currentConditions.windSpeed.toFixed(0)} km/h,{' '}
          {currentConditions.waveHeight?.toFixed(1) ?? '--'} m de ola y{' '}
          {currentConditions.pressure.toFixed(0)} hPa.
        </p>

        <button
          type="submit"
          className="w-full rounded-xl bg-emerald-500 py-2.5 font-semibold text-slate-950 hover:bg-emerald-400"
        >
          Guardar captura
        </button>
      </form>
    </div>
  );
}