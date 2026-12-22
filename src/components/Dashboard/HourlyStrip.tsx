import { Wind, Waves } from 'lucide-react';
import type { ForecastHour } from '../../types/fishing';

interface HourlyStripProps {
  hours: ForecastHour[];
  selectedTime: string;
  onSelectHour: (hour: ForecastHour) => void;
}

export function HourlyStrip({ hours, selectedTime, onSelectHour }: HourlyStripProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <h2 className="mb-3 text-sm font-semibold text-white">Previsión por horas</h2>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {hours.slice(0, 24).map((h) => {
          const isSelected = h.time === selectedTime;
          return (
            <button
              key={h.time}
              type="button"
              onClick={() => onSelectHour(h)}
              className={`flex min-w-[76px] flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs transition ${
                isSelected
                  ? 'border-sky-500 bg-sky-500/15 text-white'
                  : 'border-slate-800 bg-slate-800/40 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span className="font-semibold">{h.time.slice(11, 16)}</span>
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