import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { CatchLog } from '../../types/fishing';

type Shape = 'fish' | 'squid' | 'cuttlefish' | 'octopus' | 'eel' | 'lobster';
const COLORS: Record<string, string> = {
  lubina: '#94a3b8', dorada: '#fbbf24', sargo: '#e2e8f0', mujol: '#7dd3fc', caballa: '#38bdf8', jurel: '#a5b4fc',
  congrio: '#64748b', pulpo: '#f97316', calamar: '#f472b6', choco: '#d6b48c', sepia: '#d6b48c',
};
function normalize(s: string) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
export function speciesShape(species: string): Shape {
  const s = normalize(species);
  if (s.includes('calamar')) return 'squid';
  if (s.includes('choco') || s.includes('sepia')) return 'cuttlefish';
  if (s.includes('pulpo')) return 'octopus';
  if (s.includes('bogavante') || s.includes('langosta')) return 'lobster';
  if (s.includes('congrio') || s.includes('anguila')) return 'eel';
  return 'fish';
}
function Animal({ shape, color }: { shape: Shape; color: string }) {
  if (shape === 'squid') return <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-lg"><polygon points="50,4 24,58 76,58" fill={color}/>{[30,42,54,66].map(x=><path key={x} d={`M${x} 58 q-4 18 2 34`} stroke={color} strokeWidth="6" fill="none" strokeLinecap="round"/>)}<circle cx="42" cy="46" r="5" fill="white"/><circle cx="43" cy="46" r="2.5" fill="#020617"/></svg>;
  if (shape === 'cuttlefish') return <svg viewBox="0 0 120 90" className="h-full w-full drop-shadow-lg"><ellipse cx="60" cy="36" rx="52" ry="30" fill={color}/>{[35,50,65,80].map(x=><path key={x} d={`M${x} 62 q-3 14 2 24`} stroke={color} strokeWidth="6" fill="none" strokeLinecap="round"/>)}<circle cx="88" cy="30" r="6" fill="white"/><circle cx="90" cy="30" r="3" fill="#020617"/></svg>;
  if (shape === 'octopus') return <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-lg"><ellipse cx="50" cy="36" rx="34" ry="32" fill={color}/>{[18,34,50,66,82].map(x=><path key={x} d={`M${x} 62 q-10 18 4 30`} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round"/>)}<circle cx="40" cy="34" r="5" fill="white"/><circle cx="60" cy="34" r="5" fill="white"/></svg>;
  if (shape === 'eel') return <svg viewBox="0 0 140 70" className="h-full w-full drop-shadow-lg"><path d="M8 48 Q38 8 70 42 T132 24" stroke={color} strokeWidth="24" fill="none" strokeLinecap="round"/><circle cx="122" cy="20" r="5" fill="white"/><circle cx="124" cy="20" r="2.5" fill="#020617"/></svg>;
  return <svg viewBox="0 0 140 80" className="h-full w-full drop-shadow-lg"><ellipse cx="72" cy="40" rx="55" ry="27" fill={color}/><polygon points="22,40 2,14 2,66" fill={color}/><path d="M62 16 q16-14 30 0" fill={color} opacity=".75"/><circle cx="104" cy="34" r="6" fill="white"/><circle cx="106" cy="34" r="3" fill="#020617"/></svg>;
}

export function PersonalAquarium({ catches, onClose }: { catches: CatchLog[]; onClose: () => void }) {
  const visible = useMemo(() => [...catches].sort((a,b)=>(b.weightKg??0)-(a.weightKg??0)).slice(0,40), [catches]);
  const [selected, setSelected] = useState<CatchLog | null>(null);
  return createPortal(
    <div className="fixed inset-0 z-[80] overflow-hidden bg-cover bg-center" style={{ backgroundImage: `url(${new Date().getHours() >= 20 || new Date().getHours() < 7 ? '/aquarium/fondo-pecera-noche.jpg' : '/aquarium/fondo-pecera.jpg'})` }} role="dialog" aria-label="Mi pecera">
      <header className="relative z-10 flex items-center justify-between p-4 text-white">
        <div><h2 className="text-xl font-black">🐠 Mi pecera</h2><p className="text-sm text-sky-100">{catches.length} capturas · {new Set(catches.map(c=>normalize(c.species))).size} especies</p></div>
        <button onClick={onClose} aria-label="Cerrar pecera" className="rounded-full bg-slate-950/50 p-2"><X className="h-6 w-6"/></button>
      </header>
      {Array.from({length:28}).map((_,i)=><span key={i} className="aquarium-bubble" style={{left:`${(i*37)%96}%`,bottom:`${(i*23)%70}%`,width:5+(i%5)*3,height:5+(i%5)*3,animationDelay:`${(i%9)*0.7}s`}} />)}
      {visible.map((item,i)=>{
        const size = Math.min(118, Math.max(52, 58 + (item.weightKg ?? 0.4) * 16));
        const left = 4 + ((i * 29) % 78); const top = 15 + ((i * 17) % 62); const reverse = i % 2 === 1;
        const color = COLORS[normalize(item.species)] ?? '#7dd3fc';
        const shape = speciesShape(item.species);
        const fast = ['caballa','jurel'].includes(normalize(item.species));
        const zoneTop = shape === 'octopus' || shape === 'lobster' ? 78 : shape === 'cuttlefish' || shape === 'eel' ? 64 : shape === 'squid' ? 42 : top;
        const behavior = shape === 'squid' ? 'aquarium-jet' : shape === 'octopus' || shape === 'lobster' ? 'aquarium-crawl' : shape === 'eel' ? 'aquarium-undulate' : shape === 'cuttlefish' ? 'aquarium-hover' : fast ? 'aquarium-fast' : 'aquarium-animal';
        return <button key={item.id} onClick={()=>setSelected(item)} aria-label={`${item.species} en la pecera`} className={`${behavior} absolute`} style={{left:`${left}%`,top:`${zoneTop}%`,width:size,height:size*0.72,animationDuration:`${fast ? 3.5 : shape === 'octopus' || shape === 'lobster' ? 12 : 7+(i%6)}s`,animationDelay:`${-(i%7)}s`,transform:reverse?'scaleX(-1)':'none'}}>
          {true ? <img src={`/aquarium/${['choco','sepia'].includes(normalize(item.species)) ? 'choco' : ['caballa','pulpo','congrio','mujol','dorada','sargo','lubina','jurel','bogavante','calamar'].includes(normalize(item.species)) ? normalize(item.species) : 'pez-generico'}.png`} alt="" className="h-full w-full object-contain drop-shadow-lg" /> : <Animal shape={shape} color={color}/>}
        </button>;
      })}
      {selected && <div className="absolute inset-x-4 bottom-24 z-20 rounded-3xl bg-slate-950/90 p-4 text-white shadow-2xl">
        <div className="flex justify-between gap-3"><div><p className="text-lg font-black">{selected.species}</p><p className="text-sm text-slate-300">{selected.weightKg ? `${selected.weightKg} kg` : 'Sin peso'}{selected.lengthCm ? ` · ${selected.lengthCm} cm` : ''} · {selected.caughtAt}</p></div><button onClick={()=>setSelected(null)} aria-label="Cerrar detalle"><X className="h-5 w-5"/></button></div>
      </div>}
      {catches.length > visible.length && <p className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-950/70 px-3 py-1 text-xs text-white">Mostrando tus {visible.length} capturas mayores</p>}
    </div>,
    document.body,
  );
}
