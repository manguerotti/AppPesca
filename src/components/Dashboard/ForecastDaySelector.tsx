import { getLocalDateKey } from '../../lib/forecast-selection';

interface ForecastDaySelectorProps {
  days: string[];
  selectedDayKey: string;
  onSelectDay: (dayKey: string) => void;
}

function getDayLabel(dayKey: string, todayKey: string, tomorrowKey: string): string {
  if (dayKey === todayKey) return 'Hoy';
  if (dayKey === tomorrowKey) return 'Mañana';

  const date = new Date(`${dayKey}T12:00:00`);
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function ForecastDaySelector({
  days,
  selectedDayKey,
  onSelectDay,
}: ForecastDaySelectorProps) {
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = getLocalDateKey(tomorrow);

  return (
    <nav
      aria-label="Día de la previsión"
      className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3"
    >
      {days.map((dayKey) => {
        const isSelected = dayKey === selectedDayKey;
        return (
          <button
            key={dayKey}
            type="button"
            aria-label={`Seleccionar día ${dayKey}`}
            aria-pressed={isSelected}
            onClick={() => onSelectDay(dayKey)}
            className={`flex w-full min-w-0 items-center justify-center whitespace-nowrap rounded-xl border px-1.5 py-2 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
              isSelected
                ? 'border-sky-500 bg-sky-500/15 text-white'
                : 'border-slate-800 bg-slate-800/40 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {getDayLabel(dayKey, todayKey, tomorrowKey)}
          </button>
        );
      })}
    </nav>
  );
}
