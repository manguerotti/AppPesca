import { Cloud, CloudDrizzle, CloudRain, CloudSun, Droplets, Sun, Wind } from 'lucide-react';
import { getWeatherKind, getWeatherLabel, summarizeWeatherDays, type WeatherKind } from '../../lib/weather-forecast';
import type { ForecastHour } from '../../types/fishing';
import { IndicatorChart } from './IndicatorCharts';

const ICON_COLORS: Record<WeatherKind, string> = { sunny: 'text-amber-300', 'partly-cloudy': 'text-amber-200', cloudy: 'text-slate-300', drizzle: 'text-sky-300', rain: 'text-blue-400' };
const ICONS: Record<WeatherKind, typeof Sun> = {
  sunny: Sun,
  'partly-cloudy': CloudSun,
  cloudy: Cloud,
  drizzle: CloudDrizzle,
  rain: CloudRain,
};

interface WeatherForecastProps {
  forecast: ForecastHour[];
  selectedHour: ForecastHour;
}

export function WeatherForecast({ forecast, selectedHour }: WeatherForecastProps) {
  const selectedIndex = Math.max(0, forecast.findIndex((hour) => hour.time === selectedHour.time));
  const nextHours = forecast.slice(selectedIndex, selectedIndex + 6);
  const days = summarizeWeatherDays(forecast);
  const kind = getWeatherKind(selectedHour);
  const Icon = ICONS[kind];

  return (
    <section aria-label="Pronóstico del tiempo" className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-white">Pronóstico del tiempo</h2>
        <span className="text-xs font-medium text-sky-300">{selectedHour.time.slice(11, 16)}</span>
      </div>
      <p className="mt-1 text-xs text-slate-400">{getWeatherLabel(kind)}</p>

      <div className="mt-3 flex items-center gap-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-sky-500/15 via-slate-800/40 to-amber-500/10 p-3">
        <Icon className={`h-10 w-10 shrink-0 ${ICON_COLORS[kind]}`} aria-hidden="true" />
        <div>
          <p className="text-3xl font-bold leading-none text-white">{Math.round(selectedHour.temperature)}°</p>
          <p className="mt-1 text-xs text-slate-400">
            Sensación {selectedHour.apparentTemperature == null ? '--' : `${Math.round(selectedHour.apparentTemperature)}°`}
          </p>
        </div>
        <dl className="ml-auto grid grid-cols-3 gap-3 text-center">
          <div><dt className="text-[10px] text-slate-400">Lluvia</dt><dd className="text-sm font-semibold text-white">{Math.round(selectedHour.precipitationProbability)}%</dd></div>
          <div><dt className="text-[10px] text-slate-400">Viento</dt><dd className="text-sm font-semibold text-white">{Math.round(selectedHour.windSpeed)} km/h</dd></div>
          <div><dt className="text-[10px] text-slate-400">Rachas</dt><dd className="text-sm font-semibold text-white">{Math.round(selectedHour.windGusts)}</dd></div>
        </dl>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {nextHours.map((hour) => {
          const HourIcon = ICONS[getWeatherKind(hour)];
          const selected = hour.time === selectedHour.time;
          return (
            <div key={hour.time} className={`flex min-w-[76px] flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs ${selected ? 'border-sky-500 bg-sky-500/15 text-white' : 'border-slate-800 bg-slate-800/40 text-slate-300'}`}>
              <span className="font-semibold">{hour.time.slice(11, 16)}</span>
              <HourIcon className={`h-6 w-6 ${ICON_COLORS[getWeatherKind(hour)]}`} aria-hidden="true" />
              <span className={`font-bold ${hour.temperature >= 24 ? 'text-orange-300' : hour.temperature >= 18 ? 'text-amber-200' : 'text-sky-200'}`}>{Math.round(hour.temperature)}°</span>
              <span className="flex items-center gap-1 text-[11px] text-sky-300"><Droplets className="h-3 w-3" />{Math.round(hour.precipitationProbability)}%</span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 divide-y divide-slate-800">
        {days.map((day, index) => {
          const DayIcon = ICONS[day.kind];
          const label = index === 0 ? 'Hoy' : new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(new Date(`${day.dateKey}T12:00:00`));
          return (
            <div key={day.dateKey} className="flex items-center gap-3 py-2 text-xs">
              <span className="w-20 capitalize text-slate-300">{label}</span>
              <DayIcon className={`h-5 w-5 ${ICON_COLORS[day.kind]}`} aria-hidden="true" />
              <span className="font-semibold text-white">{Math.round(day.minTemperature)}–{Math.round(day.maxTemperature)}°</span>
              <span className="ml-auto flex items-center gap-1 text-sky-300"><Droplets className="h-3.5 w-3.5" />{Math.round(day.maxPrecipitationProbability)}%</span>
              <span className="flex items-center gap-1 text-slate-400"><Wind className="h-3.5 w-3.5" />{Math.round(day.maxWindSpeed)} km/h</span>
            </div>
          );
        })}
      </div>
      <IndicatorChart title="Temperatura y sensación" value={`${Math.round(selectedHour.temperature)}° · sensación ${selectedHour.apparentTemperature == null ? '--' : `${Math.round(selectedHour.apparentTemperature)}°`}`} forecast={forecast} selectedHour={selectedHour} series={[{ label: 'Temperatura', values: forecast.map((h) => h.temperature), color: '#fb7185', format: (v) => `${Math.round(v)}°` }, { label: 'Sensación', values: forecast.map((h) => h.apparentTemperature ?? null), color: '#fda4af', dashed: true, format: (v) => `${Math.round(v)}°` }]} />
    </section>
  );
}
