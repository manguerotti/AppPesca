import { useEffect, useState } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';
import type { CatchLog, ForecastHour, Spot } from '../../types/fishing';
import { getLocalDateKey, isCatchDateValid } from '../../lib/catch-date';
import { buildMoonOnlyConditions } from '../../lib/catch-conditions';

interface AddCatchModalProps {
  spots: Spot[];
  defaultSpotId: string;
  currentConditions: ForecastHour;
  initialCatch?: CatchLog;
  initialPhotoUrl?: string;
  onClose: () => void;
  onSave: (entry: CatchLog, photo?: File, removeExistingPhoto?: boolean) => Promise<void> | void;
}

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function AddCatchModal({ spots, defaultSpotId, currentConditions: _currentConditions, initialCatch, initialPhotoUrl, onClose, onSave }: AddCatchModalProps) {
  const [spotId, setSpotId] = useState(initialCatch?.spotId ?? defaultSpotId);
  const [author, setAuthor] = useState(initialCatch?.author === 'Anónimo' ? '' : initialCatch?.author ?? '');
  const [species, setSpecies] = useState(initialCatch?.species ?? '');
  const [weightKg, setWeightKg] = useState(initialCatch?.weightKg?.toString() ?? '');
  const [baitOrLure, setBaitOrLure] = useState(initialCatch?.baitOrLure ?? '');
  const [caughtAt, setCaughtAt] = useState(initialCatch?.caughtAt ?? getLocalDateKey());
  const [caughtTime, setCaughtTime] = useState(() => {
    if (initialCatch?.conditions?.capturedAt) {
      const date = new Date(initialCatch.conditions.capturedAt);
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    }
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [photo, setPhoto] = useState<File>();
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(initialPhotoUrl);
  const [existingPhoto, setExistingPhoto] = useState(initialCatch?.photoUrl);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialPhotoUrl && !photo && !removeExistingPhoto) {
      setPreviewUrl(initialPhotoUrl);
    }
  }, [initialPhotoUrl, photo, removeExistingPhoto]);

  useEffect(() => () => {
    if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const selectPhoto = (file?: File) => {
    setPhotoError('');
    if (!file) return;
    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setPhotoError('La foto debe ser JPEG, PNG o WebP.');
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setPhotoError('La foto no puede superar los 5 MB.');
      return;
    }
    if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setPhoto(file);
    setRemoveExistingPhoto(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setPhoto(undefined);
    setPreviewUrl(undefined);
    setRemoveExistingPhoto(Boolean(existingPhoto));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    if (!species.trim() || !baitOrLure.trim()) return;
    if (!isCatchDateValid(caughtAt)) {
      setSaveError('La fecha de captura no puede ser futura.');
      return;
    }

    const capturedAt = new Date(`${caughtAt}T${caughtTime || '12:00'}:00`);
    if (capturedAt > new Date()) {
      setSaveError('La fecha y hora de captura no pueden ser futuras.');
      return;
    }
    setSaving(true);
    const selectedSpot = spots.find((spot) => spot.id === spotId);
    try {
      await onSave({
        id: initialCatch?.id ?? crypto.randomUUID(),
        spotId,
        author: author.trim() || 'Anónimo',
        species: species.trim(),
        weightKg: weightKg ? parseFloat(weightKg) : undefined,
        baitOrLure: baitOrLure.trim(),
        caughtAt,
        photoUrl: initialCatch?.photoUrl,
        createdAt: initialCatch?.createdAt ?? new Date().toISOString(),
        conditions: selectedSpot
          ? buildMoonOnlyConditions(selectedSpot, capturedAt)
          : initialCatch?.conditions ?? {
              tideState: null, waveHeight: null, wavePeriod: null,
              windSpeed: 0, windDirection: 0, pressure: 0,
              capturedAt: capturedAt.toISOString(), conditionsSource: 'moon-only',
            },
      }, photo, removeExistingPhoto);
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudo guardar la captura.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="max-h-[calc(100vh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 text-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">{initialCatch ? 'Editar captura' : 'Registrar captura'}</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        <label className="block text-xs text-slate-400">Lugar
          <select value={spotId} onChange={(e) => setSpotId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white">
            {spots.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-slate-400">Fecha de la captura
            <input type="date" required max={getLocalDateKey()} value={caughtAt} onChange={(e) => setCaughtAt(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white" />
          </label>
          <label className="block text-xs text-slate-400">Hora
            <input type="time" required value={caughtTime} onChange={(e) => setCaughtTime(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white" />
          </label>
        </div>

        <input type="text" required placeholder="Especie (ej. Lubina, Sargo, Dorada)" value={species} onChange={(e) => setSpecies(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-sky-500" />

        <div className="grid grid-cols-2 gap-3">
          <input type="text" placeholder="Tu nombre" value={author} onChange={(e) => setAuthor(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none" />
          <input type="number" step="0.01" placeholder="Peso (kg)" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none" />
        </div>

        <input type="text" required placeholder="Cebo o señuelo (ej. Coreano, Minnow blanco)" value={baitOrLure} onChange={(e) => setBaitOrLure(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none" />

        <div className="space-y-2">
          {previewUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-slate-700">
              <img src={previewUrl} alt="Vista previa de la captura" className="h-48 w-full object-cover" />
              <button type="button" onClick={removePhoto} className="absolute right-2 top-2 rounded-full bg-slate-950/80 p-2 text-white" aria-label="Quitar foto"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 px-3 py-4 text-slate-300 hover:border-sky-500">
              <ImagePlus className="h-5 w-5" />
              Añadir foto
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => selectPhoto(e.target.files?.[0])} />
            </label>
          )}
          {previewUrl && (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-slate-300">
              <Camera className="h-4 w-4" /> Sustituir foto
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => selectPhoto(e.target.files?.[0])} />
            </label>
          )}
          {photoError && <p role="alert" className="text-xs text-rose-400">{photoError}</p>}
        </div>

        <p className="text-[11px] text-slate-400">
          Se guardarán las condiciones del spot, fecha y hora elegidos cuando estén dentro del rango de previsión; si es una captura antigua, solo Luna y luz calculables.
        </p>
        {saveError && <p role="alert" className="text-xs text-rose-400">{saveError}</p>}

        <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-500 py-2.5 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60">
          {saving ? 'Guardando...' : initialCatch ? 'Guardar cambios' : 'Guardar captura'}
        </button>
      </form>
    </div>
  );
}