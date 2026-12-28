import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { PersonalAquarium } from '../Stats/PersonalAquarium';
import type { CatchLog } from '../../types/fishing';
import { formatWeight, type RankingEntry } from '../../lib/ranking';

export function UserProfile({ entry, onClose }: { entry: RankingEntry; onClose: () => void }) {
  const [catches, setCatches] = useState<CatchLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aquariumOpen, setAquariumOpen] = useState(false);
  useEffect(() => { (async () => {
    const { data, error: rpcError } = await supabase.rpc('get_user_catches', { target_user: entry.userId });
    if (rpcError) setError('No se pudo cargar su perfil.');
    else setCatches((data ?? []).map((c: any) => ({ id: c.id, spotId: '', author: entry.displayName, species: c.species, weightKg: c.weight_kg ?? undefined, lengthCm: c.length_cm ?? undefined, baitOrLure: c.bait_or_lure, caughtAt: (c.caught_at ?? c.created_at ?? '').slice(0,10), createdAt: c.created_at, conditions: { tideState: null, waveHeight: null, wavePeriod: null, windSpeed: 0, windDirection: 0, pressure: 0 } })));
    setLoading(false);
  })(); }, [entry.userId, entry.displayName]);
  const species = useMemo(() => new Set(catches.map(c=>c.species.toLowerCase())).size, [catches]);
  return createPortal(
    <div className="fixed inset-0 z-[2100] overflow-y-auto bg-slate-950 p-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))] text-white">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center gap-3">
          {entry.avatarPath ? <img src={entry.avatarPath} alt="" className="h-16 w-16 rounded-full object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-800 text-2xl font-black text-slate-300">{entry.displayName.slice(0,1).toUpperCase()}</div>}
          <div className="flex-1"><p className="text-2xl font-black">{entry.displayName}</p><p className="text-sm text-slate-400">{catches.length || entry.catchCount} capturas</p></div>
          <button onClick={onClose} aria-label="Cerrar perfil" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800"><X className="h-5 w-5" /></button>
        </div>
        {loading ? <p className="flex items-center gap-2 text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /> Cargando perfil...</p> : error ? <p className="text-rose-300">{error}</p> : <>
          <button onClick={() => setAquariumOpen(true)} className="relative w-full overflow-hidden rounded-3xl border border-sky-500/40 bg-gradient-to-br from-sky-800 to-cyan-900 p-4 text-left shadow-lg">
            <span className="absolute right-3 top-3 rounded-full bg-sky-400 px-2 py-0.5 text-[11px] font-bold text-slate-950">{catches.length} peces</span>
            <img src="/pecera.png" alt="" className="h-20 w-20 object-contain" />
            <span className="mt-3 block text-lg font-black">Su pecera</span>
            <span className="mt-1 block text-sm text-sky-100">Sus capturas nadando, cada una con su forma</span>
          </button>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[['Capturas', String(catches.length)],['Peso total', formatWeight(catches.reduce((a,c)=>a+(c.weightKg??0),0))],['Mayor captura', (()=>{const b=[...catches].sort((a,b)=>(b.weightKg??0)-(a.weightKg??0))[0]; return b ? `${formatWeight(b.weightKg??0)} · ${b.species}` : '—';})()],['Especies', String(species)]].map(([l,v]) => <div key={l} className="rounded-2xl border border-slate-800 bg-slate-900 p-4"><p className="text-slate-400">{l}</p><p className="mt-1 text-lg font-black">{v}</p></div>)}
          </div>
        </>}
      </div>
      {aquariumOpen && <PersonalAquarium catches={catches} onClose={() => setAquariumOpen(false)} />}
    </div>, document.body);
}
