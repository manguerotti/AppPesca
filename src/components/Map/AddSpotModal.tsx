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
  onSave: (spot: Spot) => Promise<void> | void;
  initialSpot?: Spot;
  /** Latitud pre-rellenada (ej. al hacer clic en el mapa) */
  initialLat?: number;
  /** Longitud pre-rellenada (ej. al hacer clic en el mapa) */
  initialLon?: number;
}

export function AddSpotModal({
  onClose,
  onSave,
  initialSpot,
  initialLat,
  initialLon,
}: AddSpotModalProps) {
  const [name, setName] = useState(initialSpot?.name ?? '');
  const [type, setType] = useState<SpotType>(initialSpot?.type ?? 'beach');
  const [lat, setLat] = useState(initialSpot?.lat.toString() ?? initialLat?.toFixed(4) ?? '42.2085');
  const [lon, setLon] = useState(initialSpot?.lon.toString() ?? initialLon?.toFixed(4) ?? '-8.7782');
  const [facingAngle, setFacingAngle] = useState(initialSpot?.facingAngle ?? 270);
  const [notes, setNotes] = useState(initialSpot?.notes ?? '');
  const [optimalTide, setOptimalTide] = useState<Spot['optimalTide']>(initialSpot?.optimalTide ?? 'any');
  const [maxSafeWaveHeight, setMaxSafeWaveHeight] = useState(initialSpot?.maxSafeWaveHeight?.toString() ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedLat = parseFloat(lat);
    const parsedLon = parseFloat(lon);
    const parsedMaxSafe = maxSafeWaveHeight.trim() ? parseFloat(maxSafeWaveHeight) : undefined;
    if (!name.trim()) return setError('El nombre es obligatorio.');
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) return setError('Latitud no válida.');
    if (!Number.isFinite(parsedLon) || parsedLon < -180 || parsedLon > 180) return setError('Longitud no válida.');
    if (!Number.isFinite(facingAngle) || facingAngle < 0 || facingAngle > 360) return setError('Orientación no válida.');
    if (parsedMaxSafe !== undefined && (!Number.isFinite(parsedMaxSafe) || parsedMaxSafe <= 0)) {
      return setError('El oleaje máximo seguro debe ser mayor que 0.');
    }

    setSaving(true);
    try {
      await onSave({
        id: initialSpot?.id ?? crypto.randomUUID(),
        name: name.trim(),
        type,
        lat: parsedLat,
        lon: parsedLon,
        facingAngle,
        notes: notes.trim() || undefined,
        optimalTide,
        maxSafeWaveHeight: parsedMaxSafe,
      });
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No se pudo guardar el spot.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 text-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">{initialSpot ? 'Editar spot' : 'Guardar nuevo spot'}</h2>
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

        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-slate-400">
            Marea óptima
            <select
              value={optimalTide}
              onChange={(e) => setOptimalTide(e.target.value as Spot['optimalTide'])}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
            >
              <option value="any">Cualquiera</option>
              <option value="rising">Subiendo</option>
              <option value="falling">Bajando</option>
              <option value="high">Pleamar</option>
              <option value="low">Bajamar</option>
            </select>
          </label>
          <label className="text-xs text-slate-400">
            Oleaje máx. seguro (m)
            <input
              type="number"
              min="0.1"
              step="0.1"
              placeholder="Ej. 1.5"
              value={maxSafeWaveHeight}
              onChange={(e) => setMaxSafeWaveHeight(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
            />
          </label>
        </div>

        <label className="block text-xs text-slate-400">
          Orientación exacta (°)
          <input
            type="number"
            min="0"
            max="360"
            value={facingAngle}
            onChange={(e) => setFacingAngle(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
          />
        </label>

        <textarea
          rows={2}
          placeholder="Notas (parking, mejor marea, enganches...)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
        />

        {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-sky-500 py-2.5 font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60"
        >
          {saving ? 'Guardando...' : initialSpot ? 'Guardar cambios' : 'Guardar spot'}
        </button>
      </form>
    </div>
  );
}
