import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { TideData } from '../../api/tides';

interface TideChartProps {
  tides: TideData;
  currentTimeIso?: string;
}

function formatHour(iso: string) {
  return iso.slice(11, 16);
}

export function TideChart({ tides, currentTimeIso }: TideChartProps) {
  const chartData = tides.hourly.slice(0, 24).map((p) => ({
    time: formatHour(p.time),
    iso: p.time,
    height: p.height,
  }));

  const currentHourLabel = currentTimeIso ? formatHour(currentTimeIso) : chartData[0]?.time;
  const nextEvents = tides.events.slice(0, 4);

  if (tides.hourly.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-white">Curva de mareas (24h)</h2>
          <p className="text-xs text-slate-400">{tides.stationName}</p>
        </div>
        <p className="py-8 text-center text-sm text-slate-400">
          No hay datos de mareas para este día.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">Curva de mareas (24h)</h2>
          <p className="text-xs text-slate-400">{tides.stationName}</p>
        </div>

      </div>

      <div className="h-36 w-full overflow-x-auto">
        <ResponsiveContainer width="720" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 2, left: -28, bottom: 0 }}>
            <defs>
              <linearGradient id="tideGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="time"
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              interval={3}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              domain={[0, 'dataMax + 0.5']}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '0.75rem',
                fontSize: '12px',
              }}
              formatter={(value) => {
                const height = typeof value === 'number' ? value : Number(value ?? 0);
                return [Number.isFinite(height) ? `${height.toFixed(2)} m` : '—', 'Altura'];
              }}
            />
            {currentHourLabel && (
              <ReferenceLine x={currentHourLabel} stroke="#f59e0b" strokeDasharray="3 3" />
            )}
            <Area
              type="monotone"
              dataKey="height"
              stroke="#38bdf8"
              strokeWidth={2}
              fill="url(#tideGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Próximos eventos de pleamar / bajamar */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {nextEvents.map((ev) => (
          <div
            key={ev.time}
            className="flex items-center justify-between rounded-xl bg-slate-800/60 px-3 py-2 text-xs"
          >
            <div className="flex items-center gap-1.5">
              {ev.type === 'high' ? (
                <ArrowUp className="h-3.5 w-3.5 text-sky-400" />
              ) : (
                <ArrowDown className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span className="font-medium text-white">{formatHour(ev.time)}</span>
            </div>
            <span className="text-slate-300">{ev.height.toFixed(2)} m</span>
          </div>
        ))}
      </div>
    </div>
  );
}