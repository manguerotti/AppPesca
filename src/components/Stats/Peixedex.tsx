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
        {selectedEntry && selectedEntry.count > 0 && SPECIES_INFO[selectedEntry.name] && (() => { const info = SPECIES_INFO[selectedEntry.name]; return (
          <div className="fixed inset-0 z-[2200] overflow-y-auto bg-slate-950 text-white" role="dialog" aria-label={`Ficha de ${selectedEntry.name}`}>
            <div className="mx-auto max-w-2xl p-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="flex items-start gap-3">
                <button onClick={() => setSelected(null)} aria-label="Volver a la Peixedex" className="mt-1 text-2xl text-slate-300">←</button>
                <div><p className="text-2xl font-black">{selectedEntry.name}</p><p className="text-sm italic text-slate-400">{info.scientific} · {info.family}</p></div>
              </div>
              <div className="relative mx-auto my-4 flex h-56 items-center justify-center"><div className="absolute h-48 w-48 rounded-full bg-cyan-500/10" /><img src={`/aquarium/${selectedEntry.image}.png`} alt="" className="relative max-h-52 object-contain drop-shadow-2xl" /></div>
              <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-emerald-200">📅 <b>Tu mejor captura:</b> {selectedEntry.best?.weightKg ? `${selectedEntry.best.weightKg} kg` : 'sin peso'} · {selectedEntry.count} {selectedEntry.count === 1 ? 'captura' : 'capturas'} · {selectedEntry.best?.caughtAt ?? ''}</p>
              <section className="mt-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-4"><h3 className="font-black tracking-wide">MEDIDAS</h3><div className="mt-3 grid grid-cols-2 gap-2 text-sm">{[['📏 Talla típica',info.typicalSize],['↔️ Talla máxima',info.maxSize],['⚖️ Peso típico',info.typicalWeight],['🏋️ Peso máximo',info.maxWeight]].map(([l,v])=><p key={l} className="rounded-xl bg-slate-800/70 px-3 py-2 text-slate-300">{l}: <b className="text-white">{v}</b></p>)}</div></section>
              <section className="mt-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-4"><h3 className="font-black tracking-wide">HÁBITAT Y BIOLOGÍA</h3><dl className="mt-3 space-y-3 text-sm">{[['Hábitat',`🪨 ${info.habitat}`],['Profundidad',`🌊 ${info.depth}`],['Distribución',`🗺️ ${info.distribution}`],['Alimentación',`🍽️ ${info.food}`]].map(([l,v])=><div key={l}><dt className="text-slate-400">{l}</dt><dd className="mt-1 inline-block rounded-full bg-slate-800 px-3 py-1.5 text-slate-100">{v}</dd></div>)}</dl></section>
              <section className="mt-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-4"><h3 className="font-black tracking-wide">GUÍA DE PESCA</h3><dl className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-400">Mejor época</dt><dd className="mt-1 font-semibold">📅 {info.season}</dd></div><div><dt className="text-slate-400">Técnica y cebos</dt><dd className="mt-1 font-semibold">🎣 {info.technique}</dd></div></dl></section>
              <section className="mt-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-4"><h3 className="font-black tracking-wide">NORMATIVA EN GALICIA</h3><div className="mt-3 flex flex-wrap gap-2 text-sm"><p className="rounded-xl bg-slate-800/70 px-3 py-2 text-slate-300">📏 Talla mínima: <b className="text-white">{info.minSize}</b></p><p className="rounded-xl bg-slate-800/70 px-3 py-2 text-slate-300">🚫 Veda: <b className="text-white">{info.closedSeason}</b></p></div></section>
              <section className="mt-4 rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4"><h3 className="font-black text-amber-300">💡 Dato curioso</h3><p className="mt-2 text-sm text-slate-100">{info.curiosity}</p></section>
            </div>
          </div>); })()}
      </header>
    </div>, document.body);
}
