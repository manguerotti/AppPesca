import { useState } from 'react';
import { X } from 'lucide-react';
import type { Spot, SpotType } from '../../types/fishing';

interface AddSpotModalProps {
  onClose: () => void;
  onSave: (spot: Spot) => void;
}

export function AddSpotModal({ onClose, onSave }: AddSpotModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<SpotType>('beach');
  const [lat, setLat] = useState('42.2085');
  const [lon, setLon] = useState('-8.7782');
  const [facingAngle, setFacingAngle] = useState('270');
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
      facingAngle: parseInt(facingAngle, 10) || 0,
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

          <input
            type="number"
            min={0}
            max={359}
            placeholder="Orientación (°)"
            value={facingAngle}
            onChange={(e) => setFacingAngle(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none"
          />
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