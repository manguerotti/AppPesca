import { useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import {
  formatTideAxisDay,
  formatTideAxisTick,
  formatTideTooltipLabel,
  getCurrentMarkerTime,
  getInitialTideScrollLeft,
  getTideChartTickLabels,
  getTideChartTicks,
  getUpcomingTideEvents,
  TIDE_CHART_POINT_WIDTH,
} from '../../lib/tide-chart';

interface TideChartProps {
  tides: TideData;
  currentTimeIso?: string;
}

function formatHour(iso: string) {
  return iso.slice(11, 16);
}

interface TideAxisTickProps {
  x?: number;
  y?: number;
  payload?: { value?: string };
}

function TideAxisTick({ x = 0, y = 0, payload }: TideAxisTickProps) {
  const time = String(payload?.value ?? '');
  const day = formatTideAxisDay(time);

  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="middle" fill="#94a3b8" fontSize={10}>
        {day && (
          <tspan x="0" dy="0" fill="#cbd5e1" fontWeight={600}>
            {day}
          </tspan>
        )}
        <tspan x="0" dy={day ? 12 : 0}>
          {formatTideAxisTick(time)}
        </tspan>
      </text>
    </g>
  );
}

export function TideChart({ tides, currentTimeIso }: TideChartProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const chartData = useMemo(() => tides.hourly, [tides.hourly]);
  const ticks = useMemo(() => getTideChartTickLabels(chartData), [chartData]);
  const currentMarkerTime = getCurrentMarkerTime(chartData, currentTimeIso);
  const [visibleStartIso, setVisibleStartIso] = useState(chartData[0]?.time);
  const nextEvents = getUpcomingTideEvents(tides.events, visibleStartIso);
  const chartWidth = Math.max(chartData.length * TIDE_CHART_POINT_WIDTH, 480);

  useLayoutEffect(() => {
    const viewport = scrollRef.current;
    if (!viewport) return;

    const scrollLeft = getInitialTideScrollLeft(
      chartData,
      currentTimeIso,
      viewport.clientWidth
    );
    viewport.scrollLeft = scrollLeft;
    const visibleIndex = Math.floor(scrollLeft / TIDE_CHART_POINT_WIDTH);
    setVisibleStartIso(chartData[visibleIndex]?.time ?? chartData[0]?.time);
  }, [chartData, currentTimeIso, tides.stationName]);

  const handleScroll = () => {
    const viewport = scrollRef.current;
    if (!viewport) return;
    const visibleIndex = Math.floor(viewport.scrollLeft / TIDE_CHART_POINT_WIDTH);
    setVisibleStartIso(chartData[visibleIndex]?.time ?? chartData[0]?.time);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (!event.shiftKey || event.deltaY === 0) return;
    event.preventDefault();
    event.currentTarget.scrollLeft += event.deltaY;
  };

  if (tides.hourly.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="min-w-0 text-sm font-semibold text-white">Curva de mareas (72h)</h2>
          <p className="shrink-0 text-xs text-slate-400">{tides.stationName}</p>
        </div>
        <p className="py-8 text-center text-sm text-slate-400">
          No hay datos de mareas para el rango de previsión.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="min-w-0 text-sm font-semibold text-white">Curva de mareas (72h)</h2>
        <p className="shrink-0 text-xs text-slate-400">{tides.stationName}</p>
      </div>

      <div
        ref={scrollRef}
        className="h-52 w-full overflow-x-auto overscroll-x-contain"
        onScroll={handleScroll}
        onWheel={handleWheel}
        tabIndex={0}
        role="region"
        aria-label="Curva de mareas de tres días; desplázate horizontalmente para consultar horas"
      >
        <div className="h-48" style={{ width: chartWidth }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -24, bottom: 4 }}>
              <defs>
                <linearGradient id="tideGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="time"
                ticks={ticks}
                interval={0}
                tick={<TideAxisTick />}
                height={36}
                axisLine={false}
                tickLine={{ stroke: '#475569' }}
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
                labelFormatter={(label) => formatTideTooltipLabel(String(label))}
                formatter={(value) => {
                  const height = typeof value === 'number' ? value : Number(value ?? 0);
                  return [Number.isFinite(height) ? `${height.toFixed(2)} m` : '—', 'Altura'];
                }}
              />
              {chartData
                .filter(({ time }, index) => index > 0 && time.slice(11, 16) === '00:00')
                .map(({ time }) => (
                  <ReferenceLine
                    key={`day-${time}`}
                    x={time}
                    stroke="#475569"
                    strokeDasharray="2 4"
                  />
                ))}
              {currentMarkerTime && (
                <ReferenceLine
                  x={currentMarkerTime}
                  stroke="#f59e0b"
                  strokeDasharray="3 3"
                />
              )}
              <Area
                type="monotone"
                dataKey="height"
                stroke="#38bdf8"
                strokeWidth={2}
                fill="url(#tideGrad)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {nextEvents.map((event) => (
          <div
            key={event.time}
            className="flex items-center justify-between rounded-xl bg-slate-800/60 px-2.5 py-1.5 text-xs"
          >
            <div className="flex items-center gap-1.5">
              {event.type === 'high' ? (
                <ArrowUp className="h-3.5 w-3.5 text-sky-400" />
              ) : (
                <ArrowDown className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span className="font-medium text-white">
                {event.time.slice(8, 10)}/{event.time.slice(5, 7)} · {formatHour(event.time)}
              </span>
            </div>
            <span className="text-slate-300">{event.height.toFixed(2)} m</span>
          </div>
        ))}
      </div>
    </div>
  );
}
