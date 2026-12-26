import { useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import type { CatchLog } from '../../types/fishing';
import { buildShareCatchData, createShareCatchImage, shareCatchImage } from '../../lib/share-catch';

interface ShareCatchModalProps {
  item: CatchLog;
  spotName: string;
  photoUrl?: string;
  onClose: () => void;
}

export function ShareCatchModal({ item, spotName, photoUrl, onClose }: ShareCatchModalProps) {
  const [includeSpot, setIncludeSpot] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const data = buildShareCatchData(item, spotName, includeSpot);

  const handleShare = async () => {
    setSharing(true);
    setError('');
    setDone('');
    try {
      const blob = await createShareCatchImage(data, photoUrl);
      const result = await shareCatchImage(blob, data);
      setDone(result === 'shared' ? 'Tarjeta compartida.' : 'Imagen descargada.');
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === 'AbortError') return;
      setError(shareError instanceof Error ? shareError.message : 'No se pudo compartir la captura.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2100] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5" role="dialog" aria-modal="true" aria-labelledby="share-catch-title">
        <div className="flex items-start justify-between gap-3">
          <h2 id="share-catch-title" className="font-bold text-white">Compartir captura</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
          {photoUrl ? (
            <img src={photoUrl} alt={`Captura de ${item.species}`} className="h-56 w-full object-cover" />
          ) : (
            <div className="flex h-40 items-center justify-center bg-sky-950 text-6xl text-sky-400">~</div>
          )}
          <div className="p-4">
            <p className="text-xs font-bold tracking-wide text-sky-400">MAREA &amp; CAÑA</p>
            <p className="mt-1 text-2xl font-bold text-white">{data.species}</p>
            {(data.weightLabel || data.lengthLabel) && (
              <p className="text-lg font-semibold text-sky-300">
                {[data.weightLabel, data.lengthLabel].filter(Boolean).join(' · ')}
              </p>
            )}
            <p className="mt-1 text-sm text-slate-400">por {data.author} · {data.dateLabel}</p>
            <p className="text-sm text-slate-400">{data.spotLabel ?? data.baitOrLure}</p>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={includeSpot}
            onChange={(event) => setIncludeSpot(event.target.checked)}
            className="h-4 w-4 accent-sky-500"
          />
          Incluir el nombre del spot
        </label>
        <p className="mt-1 text-xs text-slate-500">Por defecto no se revela dónde pescaste.</p>

        {error && <p role="alert" className="mt-3 text-sm text-rose-400">{error}</p>}
        {done && <p className="mt-3 text-sm text-emerald-400">{done}</p>}

        <button
          type="button"
          disabled={sharing}
          onClick={handleShare}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 font-semibold text-slate-950 disabled:opacity-60"
        >
          {sharing ? <Download className="h-4 w-4 animate-pulse" /> : <Share2 className="h-4 w-4" />}
          {sharing ? 'Generando...' : 'Compartir tarjeta'}
        </button>
      </div>
    </div>
  );
}
