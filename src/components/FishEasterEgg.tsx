import { useEffect, useState } from 'react';

const STEPS = ['Saca el papel…', 'Echa la hierba…', 'Lo lía…', 'Lo enciende…', 'Calada y a pescar 🎣'];

export function FishEasterEgg({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = STEPS.map((_, index) => window.setTimeout(() => setStep(index), index * 650));
    const close = window.setTimeout(onClose, 3600);
    return () => { timers.forEach(clearTimeout); clearTimeout(close); };
  }, [onClose]);
  return (
    <button type="button" aria-label="Cerrar easter egg" onClick={onClose} className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/75 p-6 backdrop-blur-sm">
      <span className="relative block w-full max-w-sm rounded-[2rem] border border-sky-400/30 bg-slate-950/95 px-6 pb-7 pt-10 shadow-2xl">
        <img src="/header-logo.png" alt="" className="easter-fish mx-auto w-64 max-w-full" />
        <span className="relative mx-auto -mt-4 block h-24 w-64">
          {step < 3 && <span className={`easter-paper absolute left-1/2 top-8 block h-5 w-40 -translate-x-1/2 rounded-full bg-white shadow ${step === 2 ? 'easter-paper-roll' : ''}`} />}
          {step === 1 && <span className="easter-herb absolute left-1/2 top-0 -translate-x-1/2 text-2xl">🌿🌿🌿</span>}
          {step >= 2 && <span className={`absolute left-1/2 top-8 block h-3 w-36 origin-left rounded-full bg-gradient-to-r from-amber-200 via-white to-orange-300 shadow ${step >= 3 ? 'easter-joint-lit' : 'easter-joint-roll'}`} />}
          {step === 3 && <span className="easter-flame absolute right-2 top-0 text-4xl">🔥</span>}
          {step >= 4 && <span className="easter-smoke absolute right-0 top-0 text-4xl">💨</span>}
        </span>
        <span className="block text-center text-lg font-bold text-white">{STEPS[step]}</span>
        <span className="mt-1 block text-center text-xs text-slate-400">Toca para cerrar</span>
      </span>
    </button>
  );
}
