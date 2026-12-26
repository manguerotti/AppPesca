import { useState } from 'react';
import type { ForecastHour } from '../../types/fishing';

interface Series { values: Array<number | null>; color: string; dashed?: boolean }
interface ChartDef { id: string; title: string; value: string; series: Series[] }

function points(values: Array<number | null>, width: number, height: number): string {
  const nums = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (!nums.length) return '';
  const min = Math.min(...nums); const max = Math.max(...nums); const range = max - min || 1;
  return values.map((v, i) => v == null ? null : `${(i / Math.max(1, values.length - 1)) * width},${height - ((v - min) / range) * (height - 8) - 4}`).filter(Boolean).join(' ');
}

export function IndicatorCharts({ forecast, selectedHour, scoresByTime }: { forecast: ForecastHour[]; selectedHour: ForecastHour; scoresByTime: Record<string, number> }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const selectedIndex = Math.max(0, forecast.findIndex((h) => h.time === selectedHour.time));
  const score = scoresByTime[selectedHour.time];
  const charts: ChartDef[] = [
    { id: 'score', title: 'Índice de pesca', value: score == null ? '--' : `${score}`, series: [{ values: forecast.map((h) => scoresByTime[h.time] ?? null), color: '#38bdf8' }] },
    { id: 'wind', title: 'Viento y rachas', value: `${Math.round(selectedHour.windSpeed)} / ${Math.round(selectedHour.windGusts)} km/h`, series: [{ values: forecast.map((h) => h.windSpeed), color: '#2dd4bf' }, { values: forecast.map((h) => h.windGusts), color: '#5eead4', dashed: true }] },
    { id: 'wave', title: 'Oleaje y periodo', value: `${selectedHour.waveHeight?.toFixed(1) ?? '--'} m · ${selectedHour.wavePeriod?.toFixed(0) ?? '--'} s`, series: [{ values: forecast.map((h) => h.waveHeight), color: '#a78bfa' }, { values: forecast.map((h) => h.wavePeriod), color: '#c4b5fd', dashed: true }] },
    { id: 'pressure', title: 'Presión', value: `${Math.round(selectedHour.pressure)} hPa`, series: [{ values: forecast.map((h) => h.pressure), color: '#fbbf24' }] },
    { id: 'temp', title: 'Temperatura y sensación', value: `${Math.round(selectedHour.temperature)}° · sensación ${selectedHour.apparentTemperature == null ? '--' : `${Math.round(selectedHour.apparentTemperature)}°`}`, series: [{ values: forecast.map((h) => h.temperature), color: '#fb7185' }, { values: forecast.map((h) => h.apparentTemperature ?? null), color: '#fda4af', dashed: true }] },
  ];
  return (
    <section aria-label="Evolución de indicadores" className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex items-baseline justify-between"><h2 className="text-sm font-semibold text-white">Evolución 72 h</h2><span className="text-xs text-slate-400">{selectedHour.time.slice(11, 16)}</span></div>
      <div className="mt-3 space-y-3">
        {charts.map((chart) => {
          const isExpanded = expanded === chart.id; const height = isExpanded ? 150 : 64; const width = 320;
          const markerX = forecast.length > 1 ? (selectedIndex / (forecast.length - 1)) * width : 0;
          return (
            <button key={chart.id} type="button" onClick={() => setExpanded(isExpanded ? null : chart.id)} aria-expanded={isExpanded} className="block w-full rounded-2xl border border-slate-800 bg-slate-800/40 p-3 text-left">
              <span className="flex items-baseline justify-between gap-3"><span className="text-sm font-medium text-white">{chart.title}</span><span className="text-xs font-semibold text-sky-300">{chart.value}</span></span>
              <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 w-full" role="img" aria-label={`Gráfico de ${chart.title}`}>
                {[0.25, 0.5, 0.75].map((r) => <line key={r} x1="0" x2={width} y1={height * r} y2={height * r} stroke="#334155" strokeWidth="1" />)}
                {chart.series.map((s, i) => <polyline key={i} points={points(s.values, width, height)} fill="none" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />)}
                <line x1={markerX} x2={markerX} y1="0" y2={height} stroke="#f97316" strokeWidth="2" />
              </svg>
              <span className="flex justify-between text-[10px] text-slate-500"><span>Hoy</span><span>Mañana</span><span>Pasado</span></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
