import { useMemo, useState } from 'react';
import { Fish, Image, Loader2, Scale, Trophy } from 'lucide-react';
import { getCachedSignedUrl, peekCachedSignedUrl } from '../../lib/signed-url-cache';
import { CatchSocial } from './CatchSocial';
import { UserProfile } from './UserProfile';
import type { LatestCatch } from '../../lib/latest-catches';
import {
  formatWeight,
  sortRanking,
  type RankingEntry,
  type RankingTab,
} from '../../lib/ranking';

interface RankingScreenProps {
  entries: RankingEntry[];
  currentUserId: string;
  loading: boolean;
  error: string;
  onRetry: () => void;
  latestCatches?: LatestCatch[];
  latestLoading?: boolean;
  latestError?: string;
  currentDisplayName?: string;
}

const TABS: { id: RankingTab; label: string; icon: typeof Fish }[] = [
  { id: 'catches', label: 'Más capturas', icon: Fish },
  { id: 'totalWeight', label: 'Peso total', icon: Scale },
  { id: 'biggestCatch', label: 'Mayor captura', icon: Trophy },
];

const MEDALS = ['🥇', '🥈', '🥉'];

function primaryValue(entry: RankingEntry, tab: RankingTab): string {
  if (tab === 'catches') return `${entry.catchCount} ${entry.catchCount === 1 ? 'captura' : 'capturas'}`;
  if (tab === 'totalWeight') return formatWeight(entry.totalWeightKg);
  return formatWeight(entry.biggestWeightKg);
}

function secondaryValue(entry: RankingEntry, tab: RankingTab): string {
  if (tab === 'catches') return `Peso total: ${formatWeight(entry.totalWeightKg)}`;
  if (tab === 'totalWeight') return `${entry.catchCount} ${entry.catchCount === 1 ? 'captura' : 'capturas'}`;
  return entry.biggestSpecies ? `Especie: ${entry.biggestSpecies}` : 'Sin captura con peso';
}

export function RankingScreen({ entries, currentUserId, loading, error, onRetry, latestCatches = [], latestLoading = false, latestError = '', currentDisplayName = 'Anónimo' }: RankingScreenProps) {
  const [view, setView] = useState<'ranking' | 'latest'>('ranking');
  const [tab, setTab] = useState<RankingTab>('catches');
  const [photoUrls, setPhotoUrls] = useState<Record<string,string>>(() => Object.fromEntries(latestCatches.flatMap((entry) => { const url = entry.photoPath ? peekCachedSignedUrl('catch-photos', entry.photoPath) : undefined; return url ? [[entry.id, url]] : []; })));
  const [loadingPhotoId, setLoadingPhotoId] = useState<string>();
  const sortedEntries = useMemo(() => sortRanking(entries, tab), [entries, tab]);
  const [latestSpecies, setLatestSpecies] = useState('');
  const [latestUser, setLatestUser] = useState('');
  const [profileEntry, setProfileEntry] = useState<RankingEntry | null>(null);
  const [onlyPhoto, setOnlyPhoto] = useState(false);
  const latestSpeciesOptions = useMemo(() => [...new Set(latestCatches.map(c=>c.species.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')), [latestCatches]);
  const latestUserOptions = useMemo(() => [...new Map(latestCatches.map(c=>[c.userId,c.displayName])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'es')), [latestCatches]);
  const visibleLatest = useMemo(() => latestCatches.filter(c=>(!latestSpecies||c.species.trim().toLowerCase()===latestSpecies.toLowerCase())&&(!latestUser||c.userId===latestUser)&&(!onlyPhoto||Boolean(c.photoPath))), [latestCatches, latestSpecies, latestUser, onlyPhoto]);

  return (
    <section className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-white">
          <Trophy className="h-6 w-6 text-amber-400" />
          Ranking
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Clasificación de todos los usuarios según sus capturas registradas.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Vista de ranking">
        {([['ranking','Ranking'],['latest','Últimas capturas']] as const).map(([id,label]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${view === id ? 'border-sky-500 bg-sky-500/15 text-sky-300' : 'border-slate-800 bg-slate-900 text-slate-400'}`}>{label}</button>
        ))}
      </div>
      {view === 'latest' ? (
        latestLoading ? <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-8 text-sm text-slate-400"><Loader2 className="h-5 w-5 animate-spin" />Cargando capturas...</div>
        : latestError ? <div className="rounded-2xl border border-red-900/60 bg-red-950/30 p-6 text-center"><p className="text-sm text-red-200">{latestError}</p><button type="button" onClick={onRetry} className="mt-4 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white">Reintentar</button></div>
        : latestCatches.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">Todavía no hay capturas.</div>
        : <div className="space-y-3">
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="grid grid-cols-2 gap-2"><select aria-label="Filtrar últimas por especie" value={latestSpecies} onChange={e=>setLatestSpecies(e.target.value)} className="w-full rounded-xl bg-slate-800 px-3 py-2 text-sm text-white"><option value="">Todas las especies</option>{latestSpeciesOptions.map(x=><option key={x} value={x}>{x}</option>)}</select><select aria-label="Filtrar últimas por usuario" value={latestUser} onChange={e=>setLatestUser(e.target.value)} className="w-full rounded-xl bg-slate-800 px-3 py-2 text-sm text-white"><option value="">Todos los usuarios</option>{latestUserOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
            <div className="flex items-center justify-between text-xs text-slate-400"><button type="button" role="checkbox" aria-checked={onlyPhoto} onClick={()=>setOnlyPhoto(v=>!v)} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${onlyPhoto ? 'border-sky-500 bg-sky-500/15 text-sky-300' : 'border-slate-700 bg-slate-800 text-slate-300'}`}><span className={`flex h-4 w-4 items-center justify-center rounded border text-[11px] ${onlyPhoto ? 'border-sky-400 bg-sky-500 text-white' : 'border-slate-500 text-transparent'}`}>✓</span> Solo con foto</button><span>{visibleLatest.length} de {latestCatches.length}</span><button type="button" onClick={()=>{setLatestSpecies('');setLatestUser('');setOnlyPhoto(false);}} className="font-semibold text-sky-300">Limpiar filtros</button></div>
          </div>
          {visibleLatest.length===0 ? <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">Ninguna captura coincide con esos filtros.</div> : <ol className="space-y-3">{visibleLatest.map((entry) => (
          <li key={entry.id} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
            {photoUrls[entry.id] ? <img src={photoUrls[entry.id]} alt={`Captura de ${entry.species}`} className="max-h-80 w-full object-cover" /> : entry.photoPath && <button type="button" disabled={loadingPhotoId === entry.id} onClick={async () => { setLoadingPhotoId(entry.id); const url = await getCachedSignedUrl('catch-photos', entry.photoPath!); if (url) setPhotoUrls((prev) => ({ ...prev, [entry.id]: url })); setLoadingPhotoId(undefined); }} className="flex h-32 w-full flex-col items-center justify-center gap-2 bg-slate-800/60 text-sm font-semibold text-sky-300">{loadingPhotoId === entry.id ? <Loader2 className="h-6 w-6 animate-spin" /> : <Image className="h-6 w-6" />}{loadingPhotoId === entry.id ? 'Cargando foto...' : 'Ver foto'}</button>}
            <div className="flex items-center gap-3 p-3">
              <button type="button" onClick={() => setProfileEntry({ userId: entry.userId, displayName: entry.displayName, avatarPath: entry.avatarPath, catchCount: 0, totalWeightKg: 0, biggestWeightKg: 0 } as RankingEntry)}>{entry.avatarPath ? <img src={entry.avatarPath} alt="" className="h-10 w-10 rounded-full object-cover" /> : <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 font-bold text-slate-400">{entry.displayName.slice(0,1).toUpperCase()}</div>}</button>
              <div className="min-w-0 flex-1"><p className="font-semibold text-white">{entry.species}{entry.weightKg != null ? ` · ${formatWeight(entry.weightKg)}` : ''}{entry.lengthCm != null ? ` · ${entry.lengthCm} cm` : ''}</p><p className="truncate text-xs text-slate-400">{entry.displayName}{entry.userId === currentUserId ? ' · Tú' : ''} · {new Date(entry.caughtAt ?? entry.createdAt).toLocaleDateString('es-ES')}</p></div>
            </div>
            <CatchSocial catchId={entry.id} currentUserId={currentUserId} currentDisplayName={currentDisplayName} />
          </li>))}</ol>}</div>
      ) : (<>
      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Tipo de ranking">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
              tab === id
                ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-8 text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Cargando ranking...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-900/60 bg-red-950/30 p-6 text-center">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      ) : sortedEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center">
          <Trophy className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-3 text-sm text-slate-400">Todavía no hay capturas para crear el ranking.</p>
        </div>
      ) : (
        <ol className="space-y-2">
          {sortedEntries.map((entry, index) => {
            const isCurrentUser = entry.userId === currentUserId;
            return (
              <li
                key={entry.userId}
                onClick={() => setProfileEntry(entry)}
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  isCurrentUser
                    ? 'border-sky-500 bg-sky-500/15'
                    : 'border-slate-800 bg-slate-900'
                }`}
              >
                <div className="w-10 shrink-0 text-center text-lg font-bold text-slate-200">
                  {MEDALS[index] ?? `${index + 1}.`}
                </div>
                {entry.avatarPath ? (
                  <img src={entry.avatarPath} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 font-bold text-slate-400">
                    {entry.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-white">
                    {entry.displayName}
                    {isCurrentUser && <span className="ml-2 text-xs font-medium text-sky-300">Tú</span>}
                  </p>
                  <p className="truncate text-xs text-slate-400">{secondaryValue(entry, tab)}</p>
                </div>
                <div className="shrink-0 text-right font-bold text-sky-300">
                  {primaryValue(entry, tab)}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      </>)}
      {profileEntry && <UserProfile entry={profileEntry} onClose={() => setProfileEntry(null)} />}
    </section>
  );
}
