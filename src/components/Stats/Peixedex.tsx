import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { CatchLog } from '../../types/fishing';
import { SPECIES_INFO } from '../../lib/species-data';

const CATALOG: Array<{ name: string; image: string; aliases: string[] }> = [
  { name: 'Bogavante', image: 'bogavante', aliases: ['bogavante'] },
  { name: 'Caballa', image: 'caballa', aliases: ['caballa'] },
  { name: 'Cabracho', image: 'cabracho', aliases: ['cabracho'] },
  { name: 'Calamar', image: 'calamar', aliases: ['calamar'] },
  { name: 'Choco', image: 'choco', aliases: ['choco', 'sepia'] },
  { name: 'Congrio', image: 'congrio', aliases: ['congrio'] },
  { name: 'Dorada', image: 'dorada', aliases: ['dorada'] },
  { name: 'Faneca', image: 'faneca', aliases: ['faneca'] },
  { name: 'Fula negra', image: 'fula-negra', aliases: ['fula'] },
  { name: 'Gobio negro', image: 'gobio-negro', aliases: ['gobio'] },
  { name: 'Jurel', image: 'jurel', aliases: ['jurel', 'xurel'] },
  { name: 'Lubina', image: 'lubina', aliases: ['lubina'] },
  { name: 'Mújol', image: 'mujol', aliases: ['mujol'] },
  { name: 'Nécora', image: 'necora', aliases: ['necora'] },
  { name: 'Pez aguja', image: 'pez-aguja', aliases: ['aguja'] },
  { name: 'Pintarroja', image: 'pintarroja', aliases: ['pintarroja'] },
  { name: 'Pulpo', image: 'pulpo', aliases: ['pulpo'] },
  { name: 'Salmonete real', image: 'salmonete-real', aliases: ['salmonete real', 'apogon'] },
  { name: 'Sargo', image: 'sargo', aliases: ['sargo'] },
];
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export function Peixedex({ catches, onClose }: { catches: CatchLog[]; onClose: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const entries = useMemo(() => CATALOG.map((species) => {
    const mine = catches.filter((c) => species.aliases.some((a) => norm(c.species).includes(a)));
    const best = [...mine].sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0))[0];
    return { ...species, count: mine.length, best };
  }).sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || a.name.localeCompare(b.name, 'es')), [catches]);
  const caught = entries.filter((e) => e.count > 0).length;
  const selectedEntry = entries.find((e) => e.name === selected);
  return createPortal(
    <div className="fixed inset-0 z-[2100] overflow-y-auto bg-slate-950 p-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]" role="dialog" aria-label="Peixedex">
      <header className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between text-white">
          <h2 className="text-xl font-black">📖 Peixedex</h2>
          <button onClick={onClose} aria-label="Cerrar Peixedex" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-white"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 text-sm text-slate-300">{caught} de {entries.length} especies</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${(caught / entries.length) * 100}%` }} /></div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {entries.map((entry) => (
            <button key={entry.name} onClick={() => setSelected(entry.name)} className={`rounded-2xl border p-3 text-center ${entry.count ? 'border-emerald-500/50 bg-slate-900' : 'border-slate-800 bg-slate-900/50'}`}>
              <img src={`/aquarium/${entry.image}.png`} alt="" className={`mx-auto h-16 w-full object-contain ${entry.count ? '' : 'opacity-30 grayscale brightness-0 invert'}`} />
              <p className={`mt-2 text-xs font-bold ${entry.count ? 'text-white' : 'text-slate-500'}`}>{entry.count ? entry.name : '?'}</p>
              <p className="text-[11px] text-slate-400">{entry.count ? `${entry.count} · ${entry.best?.weightKg ? `${entry.best.weightKg} kg` : 'sin peso'}` : 'Por descubrir'}</p>
            </button>
          ))}
        </div>
        {selectedEntry && selectedEntry.count > 0 && SPECIES_INFO[selectedEntry.name] && (
          <div className="fixed inset-0 z-[2200] flex items-end justify-center bg-black/70 p-4 sm:items-center" role="dialog" aria-label={`Ficha de ${selectedEntry.name}`}>
            <div className="max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-5 text-white">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-xl font-black">{selectedEntry.name}</p><p className="text-sm italic text-slate-400">{SPECIES_INFO[selectedEntry.name].scientific} · {SPECIES_INFO[selectedEntry.name].family}</p></div>
                <button onClick={() => setSelected(null)} aria-label="Cerrar ficha" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800"><X className="h-5 w-5" /></button>
              </div>
              <img src={`/aquarium/${selectedEntry.image}.png`} alt="" className="mx-auto my-3 h-32 object-contain" />
              <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">Tu mejor captura: {selectedEntry.best?.weightKg ? `${selectedEntry.best.weightKg} kg` : 'sin peso'} · {selectedEntry.count} capturas · {selectedEntry.best?.caughtAt ?? ''}</p>
              <dl className="mt-4 space-y-2 text-sm">
                {([['Talla típica','typicalSize'],['Talla máxima','maxSize'],['Peso típico','typicalWeight'],['Peso máximo','maxWeight'],['Hábitat','habitat'],['Profundidad','depth'],['Distribución','distribution'],['Alimentación','food'],['Mejor época','season'],['Técnica','technique'],['Talla mínima','minSize'],['Veda','closedSeason'],['Dato curioso','curiosity']] as const).map(([label,key]) => (
                  <div key={key} className="grid grid-cols-[110px_1fr] gap-2"><dt className="font-semibold text-slate-400">{label}</dt><dd className="text-slate-100">{SPECIES_INFO[selectedEntry.name][key]}</dd></div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </header>
    </div>, document.body);
}
