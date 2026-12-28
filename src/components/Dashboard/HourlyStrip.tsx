import { Wind, Waves } from 'lucide-react';
import type { ForecastHour } from '../../types/fishing';

interface HourlyStripProps {
  hours: ForecastHour[];
  selectedTime: string;
  onSelectHour: (hour: ForecastHour) => void;
  scoresByTime?: Record<string, number>;
}

export function HourlyStrip({ hours, selectedTime, onSelectHour, scoresByTime = {} }: HourlyStripProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-white">Previsión por horas</h2>
        <span className="text-[11px] font-medium text-sky-300">Índice 0–100</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {hours.slice(0, 24).map((h) => {
          const isSelected = h.time === selectedTime;
          const score = scoresByTime[h.time];
          const circumference = 2 * Math.PI * 16;
          const tone = score === undefined ? '' : score >= 90 ? 'stroke-emerald-400' : score >= 75 ? 'stroke-teal-300' : score >= 55 ? 'stroke-sky-400' : score >= 35 ? 'stroke-amber-400' : 'stroke-rose-400';
          const tint = score === undefined ? '' : score >= 90 ? 'bg-emerald-500/10' : score >= 75 ? 'bg-teal-500/10' : score >= 55 ? 'bg-sky-500/10' : score >= 35 ? 'bg-amber-500/10' : 'bg-rose-500/10';
          return (
            <button
              key={h.time}
              type="button"
              onClick={() => onSelectHour(h)}
              className={`flex min-w-[76px] flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs transition ${
                isSelected
                  ? 'border-sky-500 bg-sky-500/15 text-white'
                  : `border-slate-800 ${tint} text-slate-300 hover:bg-slate-800`
              }`}
            >
              <span className="font-semibold">{h.time.slice(11, 16)}</span>
              {score !== undefined && (
                <span
                  role="img"
                  aria-label={`Índice ${Math.round(score)} de 100`}
                  className="relative flex h-11 w-11 items-center justify-center"
                >
                  <svg viewBox="0 0 40 40" className="h-11 w-11 -rotate-90" aria-hidden="true">
                    <circle cx="20" cy="20" r="16" fill="none" strokeWidth="4" className="stroke-slate-700" />
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference * (1 - Math.min(100, Math.max(0, score)) / 100)}
                      className={`${tone} transition-[stroke-dashoffset] duration-500`}
                    />
                  </svg>
                  <span className="absolute text-xs font-bold text-white">{Math.round(score)}</span>
                </span>
              )}
              <span className="flex items-center gap-1 text-[11px] text-sky-300">
                <Wind className="h-3 w-3" />
                {h.windSpeed.toFixed(0)}
              </span>
              <span className="flex items-center gap-1 text-[11px] text-cyan-300">
                <Waves className="h-3 w-3" />
                {h.waveHeight?.toFixed(1) ?? '--'}m
              </span>
              <span className="text-[10px] text-slate-400">{h.temperature.toFixed(0)}°C</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}