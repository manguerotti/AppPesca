import { useState } from 'react';
import { X } from 'lucide-react';
import type { Spot, SpotType } from '../../types/fishing';

const COMPASS_POINTS: Array<{ label: string; degrees: number }> = [
  { label: 'N', degrees: 0 },
  { label: 'NE', degrees: 45 },
  { label: 'E', degrees: 90 },
  { label: 'SE', degrees: 135 },
  { label: 'S', degrees: 180 },
  { label: 'SO', degrees: 225 },
  { label: 'O', degrees: 270 },
  { label: 'NO', degrees: 315 },
];

interface AddSpotModalProps {
  onClose: () => void;
  onSave: (spot: Spot) => void;
  /** Latitud pre-rellenada (ej. al hacer clic en el mapa) */
  initialLat?: number;
  /** Longitud pre-rellenada (ej. al hacer clic en el mapa) */
  initialLon?: number;
}

export function AddSpotModal({
  onClose,
  onSave,
  initialLat,
  initialLon,
}: AddSpotModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<SpotType>('beach');
  const [lat, setLat] = useState(initialLat?.toFixed(4) ?? '42.2085');
  const [lon, setLon] = useState(initialLon?.toFixed(4) ?? '-8.7782');
  const [facingAngle, setFacingAngle] = useState(270);
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      facingAngle,
      notes: notes.trim() || undefined,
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
          <h2 className="text-base font-bold text-white">Guardar nuevo spot</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          type="text"
          required
          placeholder="Nombre (ej. Cala de las Rocas)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-sky-500"
        />

        <div className="grid grid-cols-2 gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as SpotType)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
          >
            <option value="beach">Playa</option>
            <option value="rock">Roca</option>
            <option value="pier">Espigón</option>
            <option value="mixed">Mixto</option>
          </select>

          {/* Brújula de 8 puntos en lugar de input numérico */}
          <div className="flex items-end gap-1">
            <span className="text-xs text-slate-400 mb-1">Orientación</span>
            <div className="grid grid-cols-4 gap-1">
              {COMPASS_POINTS.map((point) => (
                <button
                  type="button"
                  key={point.label}
                  onClick={() => setFacingAngle(point.degrees)}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                    facingAngle === point.degrees
                      ? 'bg-sky-500 border-sky-500 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-sky-500/50'
                  }`}
                >
                  {point.label}
                  <span className="text-[10px] block text-slate-500 mt-0.5">
                    {point.degrees}°
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            step="any"
            placeholder="Latitud"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
          />
          <input
            type="number"
            step="any"
            placeholder="Longitud"
            value={lon}
            onChange={(e) => setLon(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
          />
        </div>

        <textarea
          rows={2}
          placeholder="Notas (parking, mejor marea, enganches...)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
        />

        <button
          type="submit"
          className="w-full rounded-xl bg-sky-500 py-2.5 font-semibold text-slate-950 hover:bg-sky-400"
        >
          Guardar spot
        </button>
      </form>
    </div>
  );
}
