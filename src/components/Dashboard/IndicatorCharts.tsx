import { useState, type PointerEvent } from 'react';
import type { ForecastHour } from '../../types/fishing';

export interface IndicatorSeries { label: string; values: Array<number | null>; color: string; dashed?: boolean; format: (value: number) => string }

function points(values: Array<number | null>, width: number, height: number): string {
  const nums = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (!nums.length) return '';
  const min = Math.min(...nums); const max = Math.max(...nums); const range = max - min || 1;
  return values.map((v, i) => v == null ? null : `${(i / Math.max(1, values.length - 1)) * width},${height - ((v - min) / range) * (height - 8) - 4}`).filter(Boolean).join(' ');
}

export function IndicatorChart({ title, value, forecast, selectedHour, series }: { title: string; value: string; forecast: ForecastHour[]; selectedHour: ForecastHour; series: IndicatorSeries[] }) {
  const [expanded, setExpanded] = useState(false);
  const [inspected, setInspected] = useState<number | null>(null);
  const selectedIndex = Math.max(0, forecast.findIndex((h) => h.time === selectedHour.time));
  const activeIndex = inspected ?? selectedIndex;
  const activeHour = forecast[activeIndex] ?? selectedHour;
  const width = 320; const height = expanded ? 160 : 64;
  const markerX = forecast.length > 1 ? (activeIndex / (forecast.length - 1)) * width : 0;
  const inspect = (event: PointerEvent<HTMLDivElement>) => {
    if (!expanded || forecast.length < 2) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    setInspected(Math.round(ratio * (forecast.length - 1)));
  };
  const ticks = forecast.map((hour, index) => ({ hour, index })).filter(({ hour }) => ['00', '06', '12', '18'].includes(hour.time.slice(11, 13)));
  return (
    <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-800/40 p-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium text-slate-300">{title}</span>
        <span className="text-xs font-semibold text-sky-300">{expanded ? activeHour.time.slice(5, 10).split('-').reverse().join('/') + ' ' + activeHour.time.slice(11, 16) : value}</span>
        <button type="button" onClick={() => { setExpanded(!expanded); setInspected(null); }} aria-expanded={expanded} aria-label={`${expanded ? 'Reducir' : 'Ampliar'} gráfico de ${title}`} className="text-xs font-semibold text-sky-300">{expanded ? 'Reducir' : 'Ampliar'}</button>
      </div>
      {expanded && <p className="mt-1 text-xs text-slate-300">{series.map((s) => `${s.label}: ${s.values[activeIndex] == null ? '--' : s.format(s.values[activeIndex]!)}`).join(' · ')}</p>}
      <div className="touch-none" onPointerDown={inspect} onPointerMove={(e) => { if (e.buttons) inspect(e); }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 w-full" role="img" aria-label={`Gráfico de ${title}`}>
          {[0.25, 0.5, 0.75].map((r) => <line key={r} x1="0" x2={width} y1={height * r} y2={height * r} stroke="#334155" strokeWidth="1" />)}
          {series.map((s) => <polyline key={s.label} points={points(s.values, width, height)} fill="none" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />)}
          <line x1={markerX} x2={markerX} y1="0" y2={height} stroke="#f97316" strokeWidth="2" />
        </svg>
      </div>
      {expanded && <div className="relative h-5 text-[10px] text-slate-500">{ticks.map(({ hour, index }) => <span key={hour.time} className="absolute -translate-x-1/2" style={{ left: `${forecast.length > 1 ? (index / (forecast.length - 1)) * 100 : 0}%` }}>{hour.time.slice(11, 16)}</span>)}</div>}
    </div>
  );
}
