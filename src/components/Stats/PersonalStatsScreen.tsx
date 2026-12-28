import { useState } from 'react';
import { BarChart3, Fish, MapPin, Moon, Scale, Trophy, Waves } from 'lucide-react';
import { PersonalAquarium } from './PersonalAquarium';
import { Peixedex } from './Peixedex';
import type { CatchLog, Spot } from '../../types/fishing';
import {
  calculatePersonalStats,
  formatKg,
  formatMonth,
  type StatGroup,
} from '../../lib/personal-stats';

interface PersonalStatsScreenProps {
  catches: CatchLog[];
  spots: Spot[];
}

function BarList({ groups, formatLabel }: { groups: StatGroup[]; formatLabel?: (label: string) => string }) {
  const max = Math.max(...groups.map((group) => group.count), 1);
  if (groups.length === 0) {
    return <p className="text-sm text-slate-500">Sin datos suficientes todavía.</p>;
  }
  return (
    <div className="space-y-2">
      {groups.map((group, i) => (
        <div key={group.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="truncate font-medium text-slate-200">
              {formatLabel ? formatLabel(group.label) : group.label}
            </span>
            <span className="shrink-0 text-slate-400">
              {group.count} · {formatKg(group.totalWeightKg)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full ${['bg-sky-500','bg-emerald-500','bg-amber-500','bg-violet-500','bg-rose-500','bg-cyan-500','bg-orange-500','bg-teal-500'][i % 8]}`}
              style={{ width: `${Math.max(6, (group.count / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Fish;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
        <Icon className="h-4 w-4 text-sky-400" />
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PersonalStatsScreen({ catches, spots }: PersonalStatsScreenProps) {
  const [aquariumOpen, setAquariumOpen] = useState(false);
  const [peixedexOpen, setPeixedexOpen] = useState(false);
  const stats = calculatePersonalStats(catches, spots);

  if (catches.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-800 p-8 text-center">
        <BarChart3 className="mx-auto h-9 w-9 text-slate-600" />
        <h1 className="mt-3 text-lg font-bold text-white">Estadísticas personales</h1>
        <p className="mt-2 text-sm text-slate-400">
          Registra tu primera captura y aquí verás tus especies, spots y meses más productivos.
        </p>
      </section>
    );
  }

  const cards = [
    { label: 'Capturas', value: String(stats.totalCatches) },
    { label: 'Peso total', value: formatKg(stats.totalWeightKg) },
    { label: 'Peso medio', value: formatKg(stats.averageWeightKg) },
    {
      label: 'Mayor captura',
      value: stats.biggestCatch
        ? `${formatKg(stats.biggestCatch.weightKg ?? null)} · ${stats.biggestCatch.species}`
        : '--',
    },
  ];

  return (
    <div className="space-y-4">
      <header>
        <h1 className="flex items-center gap-2 text-xl font-bold text-white">
          <BarChart3 className="h-6 w-6 text-sky-400" />
          Estadísticas personales
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {stats.activeMonths} {stats.activeMonths === 1 ? 'mes activo' : 'meses activos'}
          {stats.lastCatchDate ? ` · Última captura: ${stats.lastCatchDate}` : ''}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setAquariumOpen(true)} className="relative overflow-hidden rounded-3xl border border-sky-500/40 bg-gradient-to-br from-sky-800 to-cyan-900 p-4 text-left text-white shadow-lg">
          <span className="absolute right-3 top-3 rounded-full bg-sky-400 px-2 py-0.5 text-[11px] font-bold text-slate-950">{catches.length} peces</span>
          <img src="/pecera.png" alt="" className="h-20 w-20 object-contain" />
          <span className="mt-3 block text-lg font-black">Mi pecera</span>
          <span className="mt-1 block text-sm text-sky-100">Tus capturas nadando, cada una con su forma</span>
        </button>
        <button onClick={() => setPeixedexOpen(true)} className="relative overflow-hidden rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-800 to-teal-900 p-4 text-left text-white shadow-lg">
          <span className="absolute right-3 top-3 rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-bold text-slate-950">{new Set(catches.map(c=>c.species.toLowerCase())).size} especies</span>
          <img src="/peixedex.png" alt="" className="h-20 w-20 object-contain" />
          <span className="mt-3 block text-lg font-black">Peixedex</span>
          <span className="mt-1 block text-sm text-emerald-100">Especies descubiertas y las que te faltan</span>
        </button>
      </div>
      {aquariumOpen && <PersonalAquarium catches={catches} onClose={() => setAquariumOpen(false)} />}
      {peixedexOpen && <Peixedex catches={catches} onClose={() => setPeixedexOpen(false)} />}
      <div className="grid grid-cols-2 gap-3">
        {cards.map((card, i) => (
          <div key={card.label} className={`rounded-2xl border p-4 ${['border-sky-500/30 bg-sky-500/10','border-emerald-500/30 bg-emerald-500/10','border-amber-500/30 bg-amber-500/10','border-violet-500/30 bg-violet-500/10'][i % 4]}`}>
            <p className="text-xs text-slate-400">{card.label}</p>
            <p className="mt-1 truncate text-xl font-bold text-white">{card.value}</p>
          </div>
        ))}
      </div>

      <Section title="Capturas por mes" icon={BarChart3}>
        <BarList groups={stats.byMonth} formatLabel={formatMonth} />
      </Section>

      <Section title="Especies más pescadas" icon={Fish}>
        <BarList groups={stats.bySpecies} />
      </Section>

      <Section title="Mejores spots" icon={MapPin}>
        <BarList groups={stats.bySpot} />
      </Section>

      <Section title="Por señuelo" icon={Fish}>
        <BarList groups={stats.byLure} />
      </Section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Section title="Por estado de marea" icon={Waves}>
          <BarList groups={stats.byTideState} />
        </Section>
        <Section title="Por fase lunar" icon={Moon}>
          <BarList groups={stats.byMoonPhase} />
        </Section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Section title="Por índice de pesca" icon={BarChart3}>
          <BarList groups={stats.byFishingScore} />
        </Section>
        <Section title="Por coeficiente de marea" icon={Waves}>
          <BarList groups={stats.byTideCoefficient} />
        </Section>
        <Section title="Por viento" icon={Waves}>
          <BarList groups={stats.byWind} />
        </Section>
        <Section title="Por oleaje" icon={Waves}>
          <BarList groups={stats.byWave} />
        </Section>
        <Section title="Por presión" icon={Scale}>
          <BarList groups={stats.byPressureTrend} />
        </Section>
        <Section title="Por luz del día" icon={Moon}>
          <BarList groups={stats.byLight} />
        </Section>
      </div>

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <Scale className="mt-0.5 h-4 w-4 shrink-0" />
        Las capturas antiguas o incompletas se cuentan en los totales, pero no inventan peso, marea ni fase lunar.
      </p>
      <p className="sr-only">
        <Trophy /> Estadísticas calculadas solo con tus capturas.
      </p>
    </div>
  );
}
