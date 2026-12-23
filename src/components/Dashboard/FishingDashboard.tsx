import { Wind, Waves, Gauge } from 'lucide-react';
import { ScoreGauge } from './ScoreGauge';
import type { Spot, ForecastHour, FishingScore } from '../../types/fishing';

interface FishingDashboardProps {
  spot: Spot;
  current: ForecastHour;
  score: FishingScore;
  scoreLoading?: boolean;
}

const WIND_LABEL: Record<FishingScore['windRelation'], string> = {
  onshore: 'De cara (onshore)',
  'cross-shore': 'De lado (cross-shore)',
  offshore: 'De espalda (offshore)',
};

export function FishingDashboard({
  spot,
  current,
  score,
  scoreLoading = false,
}: FishingDashboardProps) {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-bold text-white">{spot.name}</h1>
        <p className="text-xs text-slate-400 capitalize">
          {spot.type} · Orientación {spot.facingAngle}°
        </p>
      </header>

      <ScoreGauge score={score} loading={scoreLoading} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Viento */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Wind className="h-4 w-4 text-sky-400" />
            Viento
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {current.windSpeed.toFixed(0)} <span className="text-sm font-normal text-slate-400">km/h</span>
          </p>
          <p className="mt-1 text-xs text-slate-300">{WIND_LABEL[score.windRelation]}</p>
        </div>

        {/* Oleaje */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Waves className="h-4 w-4 text-cyan-400" />
            Oleaje
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {current.waveHeight?.toFixed(1) ?? '--'} <span className="text-sm font-normal text-slate-400">m</span>
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Periodo: {current.swellPeriod ?? current.wavePeriod ?? '--'} s
          </p>
        </div>

        {/* Presión */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Gauge className="h-4 w-4 text-indigo-400" />
            Presión
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {current.pressure.toFixed(0)} <span className="text-sm font-normal text-slate-400">hPa</span>
          </p>
          <p className="mt-1 text-xs capitalize text-slate-300">
            Tendencia: {score.pressureTrend === 'falling' ? 'Bajando' : score.pressureTrend === 'rising' ? 'Subiendo' : 'Estable'}
          </p>
        </div>
      </div>
    </section>
  );
}