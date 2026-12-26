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
  const [facingAngle, setFacingAngle] = useState(((initialSpot?.facingAngle ?? 270) % 360 + 360) % 360);
  const [notes, setNotes] = useState(initialSpot?.notes ?? '');
  const [optimalTide, setOptimalTide] = useState<Spot['optimalTide']>(initialSpot?.optimalTide ?? 'any');
  const [maxSafeWaveHeight, setMaxSafeWaveHeight] = useState(initialSpot?.maxSafeWaveHeight?.toString() ?? '');
  const nearestCompassPoint = COMPASS_POINTS.reduce((nearest, point) => {
    const distance = Math.abs(((facingAngle - point.degrees + 540) % 360) - 180);
    const nearestDistance = Math.abs(((facingAngle - nearest.degrees + 540) % 360) - 180);
    return distance < nearestDistance ? point : nearest;
  }, COMPASS_POINTS[0]);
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
        className="max-h-[92dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 text-sm"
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

        <select
          value={type}
          onChange={(e) => setType(e.target.value as SpotType)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
        >
          <option value="beach">Playa</option>
          <option value="rock">Roca</option>
          <option value="pier">Espigón</option>
          <option value="mixed">Mixto</option>
        </select>

        <section aria-label="Orientación del spot" className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
          <h3 className="text-sm font-semibold text-white">Orientación del spot</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Hacia dónde miras al mar desde el pesquero. Sirve para saber si el viento te da de cara, de espalda o cruzado.
          </p>

          <div className="relative mx-auto mt-4 aspect-square w-full max-w-64 rounded-full border border-slate-700 bg-[radial-gradient(circle_at_center,#16263f_0_34%,#0f1c30_35%_68%,#0b1628_69%)]">
            <div className="absolute inset-[12%] rounded-full border border-dashed border-slate-700" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <span className="block text-3xl font-bold leading-none text-white">{nearestCompassPoint.label}</span>
              <span className="mt-1 block text-sm font-semibold text-sky-300">{facingAngle}°</span>
            </div>
            {COMPASS_POINTS.map((point) => {
              const radians = ((point.degrees - 90) * Math.PI) / 180;
              const left = 50 + 39 * Math.cos(radians);
              const top = 50 + 39 * Math.sin(radians);
              const selected = nearestCompassPoint.degrees === point.degrees;
              return (
                <button
                  type="button"
                  key={point.label}
                  aria-label={`Orientación ${point.label} ${point.degrees} grados`}
                  aria-pressed={selected}
                  onClick={() => setFacingAngle(point.degrees)}
                  style={{ left: `${left}%`, top: `${top}%` }}
                  className={`absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-2xl border text-sm font-bold transition-colors ${
                    selected
                      ? 'border-sky-400 bg-sky-500 text-white shadow-[0_0_0_4px_rgba(14,165,233,0.18)]'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-sky-500/60'
                  }`}
                >
                  {point.label}
                  <span className={`text-[10px] font-medium ${selected ? 'text-sky-100' : 'text-slate-500'}`}>
                    {point.degrees}°
                  </span>
                </button>
              );
            })}
          </div>

          <label className="mt-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300">
            Ajuste fino
            <input
              type="range"
              min="0"
              max="359"
              step="1"
              value={facingAngle}
              onChange={(e) => setFacingAngle(Number(e.target.value))}
              className="min-w-0 flex-1 accent-sky-500"
            />
            <span className="w-12 text-right text-sm font-bold text-sky-300">{facingAngle}°</span>
          </label>
        </section>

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
