import { useState } from 'react';
import { Fish, Image, Loader2, Plus, Pencil, Share2, Trash2, Wind, Waves, X } from 'lucide-react';
import type { CatchLog, Spot } from '../../types/fishing';
import { getCachedSignedUrl, peekCachedSignedUrl } from '../../lib/signed-url-cache';
import { ShareCatchModal } from './ShareCatchModal';
import { CatchSocial } from '../Ranking/CatchSocial';

interface CatchFeedProps {
  catches: CatchLog[];
  spots: Spot[];
  currentUserId: string;
  onOpenAddCatch: () => void;
  onDeleteCatch: (catchId: string) => Promise<void>;
  onEditCatch: (catchItem: CatchLog) => void;
  currentDisplayName?: string;
}

export function CatchFeed({ catches, spots, currentUserId, onOpenAddCatch, onDeleteCatch, onEditCatch, currentDisplayName = 'Anónimo' }: CatchFeedProps) {
  const [confirming, setConfirming] = useState<CatchLog>();
  const [sharing, setSharing] = useState<CatchLog>();
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>(() => Object.fromEntries(catches.flatMap((item) => { const url = item.photoUrl ? peekCachedSignedUrl('catch-photos', item.photoUrl) : undefined; return url ? [[item.id, url]] : []; })));
  const [loadingPhotoId, setLoadingPhotoId] = useState<string>();
  const [photoErrorId, setPhotoErrorId] = useState<string>();
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const getSpotName = (spotId: string) => spots.find((s) => s.id === spotId)?.name ?? 'Spot desconocido';

  const loadPhoto = async (item: CatchLog) => {
    if (!item.photoUrl || photoUrls[item.id]) return;
    setLoadingPhotoId(item.id); setPhotoErrorId(undefined);
    const url = await getCachedSignedUrl('catch-photos', item.photoUrl);
    if (!url) setPhotoErrorId(item.id);
    else setPhotoUrls((prev) => ({ ...prev, [item.id]: url }));
    setLoadingPhotoId(undefined);
  };

  const confirmDelete = async () => {
    if (!confirming) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDeleteCatch(confirming.id);
      setConfirming(undefined);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'No se pudo borrar la captura.');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (date: string) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date.slice(0, 10)}T12:00:00`));

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Diario de capturas</h1>
        <button type="button" onClick={onOpenAddCatch} className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400">
          <Plus className="h-4 w-4" /> Registrar captura
        </button>
      </div>

      {catches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">Todavía no hay capturas registradas. ¡Sube la primera!</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {catches.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
              {photoUrls[item.id] ? <img src={photoUrls[item.id]} alt={`Captura de ${item.species}`} className="h-52 w-full object-cover" /> : item.photoUrl && (
                <button type="button" onClick={() => void loadPhoto(item)} disabled={loadingPhotoId === item.id} className="flex h-32 w-full flex-col items-center justify-center gap-2 bg-slate-800/60 text-sm font-semibold text-sky-300">
                  {loadingPhotoId === item.id ? <Loader2 className="h-6 w-6 animate-spin" /> : <Image className="h-6 w-6" />}
                  {loadingPhotoId === item.id ? 'Cargando foto...' : photoErrorId === item.id ? 'Reintentar foto' : 'Ver foto'}
                </button>
              )}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 font-bold text-white"><Fish className="h-4 w-4 text-emerald-400" />{item.species}</h3>
                    <p className="text-xs text-slate-400">{getSpotName(item.spotId)} · por {item.author}</p>
                    <p className="mt-1 text-xs text-sky-300">Capturada el {formatDate(item.caughtAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.weightKg && <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white">{item.weightKg} kg</span>}
                    <button type="button" onClick={() => { void loadPhoto(item); setSharing(item); }} className="rounded-lg p-2 text-slate-400 hover:bg-sky-500/10 hover:text-sky-400" aria-label={`Compartir captura de ${item.species}`}><Share2 className="h-4 w-4" /></button>
                    {currentUserId && (
                      <>
                        <button type="button" onClick={() => onEditCatch(item)} className="rounded-lg p-2 text-slate-400 hover:bg-sky-500/10 hover:text-sky-400" aria-label={`Editar captura de ${item.species}`}><Pencil className="h-4 w-4" /></button>
                        <button type="button" onClick={() => { setDeleteError(''); setConfirming(item); }} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400" aria-label={`Borrar captura de ${item.species}`}><Trash2 className="h-4 w-4" /></button>
                      </>
                    )}
                  </div>
                </div>

                <p className="mt-2 text-xs text-slate-300">Cebo/señuelo: <span className="font-medium text-white">{item.baitOrLure}</span></p>
                {item.caughtAt === item.createdAt.slice(0, 10) ? (
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-400">
                    {item.conditions?.windSpeed > 0 && <span className="flex items-center gap-1 rounded-lg bg-slate-800/70 px-2 py-1"><Wind className="h-3 w-3 text-sky-400" />{item.conditions.windSpeed.toFixed(0)} km/h</span>}
                    {item.conditions?.waveHeight != null && <span className="flex items-center gap-1 rounded-lg bg-slate-800/70 px-2 py-1"><Waves className="h-3 w-3 text-cyan-400" />{item.conditions.waveHeight.toFixed(1)} m</span>}
                    {item.conditions?.pressure > 0 && <span className="rounded-lg bg-slate-800/70 px-2 py-1">{item.conditions.pressure.toFixed(0)} hPa</span>}
                  </div>
                ) : <p className="mt-3 text-[11px] text-slate-500">Sin condiciones meteorológicas actuales</p>}
              </div>
              <CatchSocial catchId={item.id} currentUserId={currentUserId} currentDisplayName={currentDisplayName} />
            </article>
          ))}
        </div>
      )}

      {deleteError && !confirming && <p role="alert" className="text-sm text-rose-400">{deleteError}</p>}

      {sharing && (
        <ShareCatchModal
          item={sharing}
          spotName={getSpotName(sharing.spotId)}
          photoUrl={photoUrls[sharing.id]}
          onClose={() => setSharing(undefined)}
        />
      )}

      {confirming && (
        <div className="fixed inset-0 z-[2100] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-bold text-white">¿Borrar esta captura?</h2><p className="mt-2 text-sm text-slate-300">{confirming.species} · {getSpotName(confirming.spotId)} · {formatDate(confirming.caughtAt)}</p></div>
              <button type="button" onClick={() => setConfirming(undefined)} className="text-slate-400 hover:text-white" aria-label="Cerrar"><X className="h-5 w-5" /></button>
            </div>
            {deleteError && <p role="alert" className="mt-3 text-sm text-rose-400">{deleteError}</p>}
            <div className="mt-5 flex gap-3">
              <button type="button" disabled={deleting} onClick={() => setConfirming(undefined)} className="flex-1 rounded-xl border border-slate-700 py-2.5 text-slate-200">Cancelar</button>
              <button type="button" disabled={deleting} onClick={confirmDelete} className="flex-1 rounded-xl bg-rose-500 py-2.5 font-semibold text-white">{deleting ? 'Borrando...' : 'Borrar'}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}