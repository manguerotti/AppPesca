import { useEffect, useMemo, useRef, useState } from 'react';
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
export function aquariumSize(species: string, weightKg?: number): number {
  const sp = normalize(species);
  const scale: Array<[string, number, number, number]> = [
    ['salmonete real', 40, 56, 0.07], ['apogon', 40, 56, 0.07],
    ['gobio', 38, 54, 0.15], ['fula', 44, 62, 0.25], ['aguja', 52, 72, 0.3],
    ['necora', 52, 72, 0.5], ['pintarroja', 58, 80, 0.8], ['faneca', 58, 82, 0.8],
    ['cabracho', 60, 86, 1], ['caballa', 62, 86, 0.8], ['jurel', 62, 88, 1], ['xurel', 62, 88, 1], ['sargo', 64, 90, 1.2],
    ['choco', 58, 84, 1], ['sepia', 58, 84, 1], ['calamar', 62, 92, 1.2],
    ['dorada', 78, 112, 3], ['mujol', 78, 112, 3], ['lubina', 84, 122, 4],
    ['bogavante', 76, 108, 2], ['pulpo', 80, 116, 3], ['congrio', 88, 128, 5],
  ];
  const found = scale.find(([name]) => sp.includes(name));
  if (!found) return Math.min(118, Math.max(52, 58 + (weightKg ?? 0.4) * 16));
  const [, min, max, typical] = found;
  const ratio = Math.min(1.6, Math.max(0.35, (weightKg ?? typical) / typical));
  return Math.round(Math.min(max, Math.max(min, min + (max - min) * Math.min(1, ratio / 1.6))));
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
  const animalRefs = useRef<Array<HTMLButtonElement | null>>([]);
  useEffect(() => { const prev=document.body.style.overflow; document.body.style.overflow='hidden'; return ()=>{document.body.style.overflow=prev;}; }, []);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const W = window.innerWidth; const H = window.innerHeight;
    const agents = visible.map((item, i) => {
      const shape = speciesShape(item.species); const fast = ['caballa','jurel','xurel','pez aguja','aguja'].includes(normalize(item.species));
      const sp = normalize(item.species); const zone = sp.includes('cabracho') ? [0.70, 0.84] : sp.includes('salmonete real') || sp.includes('apogon') ? [0.44, 0.68] : sp.includes('necora') ? [0.74, 0.85] : sp.includes('gobio') ? [0.70, 0.84] : sp.includes('fula') ? [0.42, 0.68] : sp.includes('pintarroja') ? [0.72, 0.84] : sp.includes('faneca') ? [0.56, 0.76] : sp.includes('aguja') ? [0.14, 0.34] : shape === 'octopus' || shape === 'lobster' ? [0.76, 0.84] : shape === 'cuttlefish' || shape === 'eel' ? [0.58, 0.76] : shape === 'squid' ? [0.28, 0.62] : [0.16, 0.66];
      const x = W * (0.08 + ((i * 29) % 78) / 100); const y = H * (zone[0] + ((i * 17) % 100) / 100 * (zone[1] - zone[0]));
      return { species: sp, x, y, vx: (i % 2 ? -1 : 1) * (fast ? 55 : 24), vy: 0, tx: x, ty: y, zone, fast, shape, phase: i * 1.7, pause: 0 };
    });
    let raf = 0; let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      agents.forEach((a, i) => {
        if (Math.hypot(a.tx - a.x, a.ty - a.y) < 45 || Math.random() < dt * 0.08) {
          a.tx = W * (0.05 + Math.random() * 0.82);
          a.ty = H * (a.zone[0] + Math.random() * (a.zone[1] - a.zone[0]));
          a.pause = a.species.includes('cabracho') ? 2 + Math.random() * 3.5 : a.species.includes('necora') ? 1.5 + Math.random() * 3 : a.species.includes('gobio') ? 1 + Math.random() * 2.5 : a.shape === 'octopus' || a.shape === 'lobster' || a.shape === 'cuttlefish' ? Math.random() * 2.5 : Math.random() * 0.5;
        }
        const dx = a.tx - a.x; const dy = a.ty - a.y; const dist = Math.max(1, Math.hypot(dx, dy));
        const speed = a.pause > 0 ? 0 : a.species.includes('cabracho') ? 16 : a.species.includes('salmonete real') || a.species.includes('apogon') ? 20 : a.species.includes('necora') ? 14 : a.species.includes('gobio') ? 22 : a.species.includes('fula') ? 27 : a.species.includes('pintarroja') ? 17 : a.species.includes('faneca') ? 24 : a.fast ? 72 : a.shape === 'squid' ? 48 : a.shape === 'octopus' || a.shape === 'lobster' ? 13 : a.shape === 'cuttlefish' ? 18 : 32;
        a.pause = Math.max(0, a.pause - dt);
        const pulse = a.shape === 'squid' ? 0.45 + Math.max(0, Math.sin(now / 420 + a.phase)) * 1.25 : 1;
        a.vx += ((dx / dist) * speed * pulse - a.vx) * Math.min(1, dt * (a.fast ? 1.4 : 0.8));
        a.vy += ((dy / dist) * speed * 0.72 - a.vy) * Math.min(1, dt * 0.9);
        a.x = Math.max(8, Math.min(W - 130, a.x + a.vx * dt));
        a.y = Math.max(H * a.zone[0], Math.min(H * a.zone[1], a.y + a.vy * dt + Math.sin(now / 650 + a.phase) * (a.shape === 'eel' ? 0.55 : 0.22)));
        const el = animalRefs.current[i]; if (!el) return;
        const flip = a.vx < -2 ? -1 : 1;
        const tilt = Math.max(-14, Math.min(14, a.vy * 0.28)) * flip;
        el.style.transform = `translate(${a.x}px, ${a.y}px) scaleX(${flip}) rotate(${tilt}deg)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible]);
  return createPortal(
    <div className="fixed inset-0 z-[2200] touch-none overflow-hidden overscroll-none bg-cover bg-center" style={{ backgroundImage: `url(${new Date().getHours() >= 20 || new Date().getHours() < 7 ? '/aquarium/fondo-pecera-noche.jpg' : '/aquarium/fondo-pecera.jpg'})` }} role="dialog" aria-label="Mi pecera">
      <header className="relative z-30 flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))] text-white">
        <div><h2 className="text-xl font-black">🐠 Mi pecera</h2><p className="text-sm text-sky-100">{catches.length} capturas · {new Set(catches.map(c=>normalize(c.species))).size} especies</p></div>
        
      </header>
      <button onClick={onClose} aria-label="Cerrar pecera" className="fixed bottom-28 right-4 z-[120] flex h-12 w-12 items-center justify-center rounded-full bg-slate-950/80 text-2xl font-black text-white shadow-2xl ring-2 ring-white/70">✕</button>
      {Array.from({length:28}).map((_,i)=><span key={i} className="aquarium-bubble" style={{left:`${(i*37)%96}%`,bottom:`${(i*23)%70}%`,width:5+(i%5)*3,height:5+(i%5)*3,animationDelay:`${(i%9)*0.7}s`}} />)}
      {visible.map((item,i)=>{
        const size = aquariumSize(item.species, item.weightKg);
        const left = 4 + ((i * 29) % 78); const top = 15 + ((i * 17) % 62); const reverse = i % 2 === 1;
        const color = COLORS[normalize(item.species)] ?? '#7dd3fc';
        const shape = speciesShape(item.species);
        const fast = ['caballa','jurel','xurel','pez aguja','aguja'].includes(normalize(item.species));
        const zoneTop = shape === 'octopus' || shape === 'lobster' ? 78 : shape === 'cuttlefish' || shape === 'eel' ? 64 : shape === 'squid' ? 42 : top;
        const behavior = shape === 'squid' ? 'aquarium-jet' : shape === 'octopus' || shape === 'lobster' ? 'aquarium-crawl' : shape === 'eel' ? 'aquarium-undulate' : shape === 'cuttlefish' ? 'aquarium-hover' : fast ? 'aquarium-fast' : 'aquarium-animal';
        return <button ref={el => { animalRefs.current[i] = el; }} key={item.id} onClick={()=>setSelected(item)} aria-label={`${item.species} en la pecera`} className="absolute left-0 top-0 will-change-transform" style={{width:size,height:size*0.72,transform:`translate(${left}vw, ${zoneTop}vh) scaleX(${reverse?-1:1})`}}>
          {true ? <img src={`/aquarium/${['choco','sepia'].includes(normalize(item.species)) ? 'choco' : ['caballa','pulpo','congrio','mujol','dorada','sargo','lubina','jurel','bogavante','calamar','faneca','pintarroja'].includes(normalize(item.species)) ? normalize(item.species) === 'xurel' ? 'jurel' : normalize(item.species) : normalize(item.species).includes('cabracho') ? 'cabracho' : normalize(item.species).includes('salmonete real') || normalize(item.species).includes('apogon') ? 'salmonete-real' : normalize(item.species).includes('necora') ? 'necora' : normalize(item.species).includes('gobio') ? 'gobio-negro' : normalize(item.species).includes('fula') ? 'fula-negra' : normalize(item.species).includes('aguja') ? 'pez-aguja' : 'pez-generico'}.png`} alt="" className="h-full w-full object-contain drop-shadow-lg" /> : <Animal shape={shape} color={color}/>}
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
