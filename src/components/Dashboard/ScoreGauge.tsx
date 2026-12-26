import { AlertTriangle } from 'lucide-react';
import type { FishingScore } from '../../types/fishing';

interface ScoreGaugeProps {
  score: FishingScore;
  loading?: boolean;
}

const LABEL_COLORS: Record<FishingScore['label'], string> = {
  Épica: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  'Muy buena': 'text-teal-300 border-teal-500/40 bg-teal-500/10',
  Buena: 'text-sky-400 border-sky-500/40 bg-sky-500/10',
  Regular: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
  Mala: 'text-rose-400 border-rose-500/40 bg-rose-500/10',
};

export function ScoreGauge({ score, loading = false }: ScoreGaugeProps) {
  return (
    <div
      aria-busy={loading}
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Índice de pesca
          </p>
          <div className="mt-1 flex min-h-[60px] items-baseline gap-2">
            {loading ? (
              <span role="status" className="text-sm text-slate-400">
                Actualizando índice...
              </span>
            ) : (
              <>
                <span className="text-5xl font-bold tracking-tight text-white">
                  {score.total}
                </span>
                <span className="text-sm text-slate-500">/ 100</span>
              </>
            )}
          </div>
        </div>

        {!loading && (
          <span
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${LABEL_COLORS[score.label]}`}
          >
            {score.label}
          </span>
        )}
      </div>

      {!loading && (
        <>
          {/* Desglose rápido */}
          <div className="mt-4 grid grid-cols-5 gap-2 text-center text-xs">
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Viento</div>
              <div className="font-semibold text-white">{score.breakdown.wind}/25</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Oleaje</div>
              <div className="font-semibold text-white">{score.breakdown.swell}/25</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Presión</div>
              <div className="font-semibold text-white">{score.breakdown.pressure}/15</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Marea</div>
              <div className="font-semibold text-white">{score.breakdown.tide}/20</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Luz</div>
              <div className="font-semibold text-white">{score.breakdown.light}/15</div>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Confianza: {score.confidence}%{score.reasons.length > 0 ? ` · ${score.reasons.join(' · ')}` : ''}
          </p>

          {/* Aviso de seguridad en roca/espigón */}
          {score.safetyWarning && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{score.safetyWarning}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}