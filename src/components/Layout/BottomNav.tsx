import { BarChart3, Compass, Map as MapIcon, Fish, Trophy } from 'lucide-react';

export type AppTab = 'dashboard' | 'map' | 'catches' | 'ranking' | 'stats' | 'compare' | 'profile';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const ITEMS: { id: AppTab; label: string; icon: typeof Compass }[] = [
  { id: 'dashboard', label: 'Hoy', icon: Compass },
  { id: 'map', label: 'Mapa', icon: MapIcon },
  { id: 'catches', label: 'Capturas', icon: Fish },
  { id: 'ranking', label: 'Ranking', icon: Trophy },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
];

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const activeIndex = Math.max(0, ITEMS.findIndex((item) => item.id === activeTab));
  return (
    <nav aria-label="Navegación principal" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[1500] mx-auto max-w-2xl rounded-full border border-slate-700/70 bg-slate-950/85 shadow-2xl shadow-black/50 backdrop-blur-xl">
      <div className="relative flex items-center justify-around gap-1 p-1.5">
        <span
          aria-hidden="true"
          data-testid="bottom-nav-indicator"
          className="absolute bottom-1.5 top-1.5 rounded-full bg-sky-500 shadow-lg shadow-sky-950/40 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            left: '0.375rem',
            width: `calc((100% - 0.75rem - ${(ITEMS.length - 1) * 0.25}rem) / ${ITEMS.length})`,
            transform: `translateX(calc(${activeIndex * 100}% + ${activeIndex * 0.25}rem))`,
          }}
        />
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`relative z-10 flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-2 text-[11px] font-medium transition-all duration-300 ease-out active:scale-95 ${
                isActive
                  ? 'text-white'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
              }`}
            >
              <Icon className={`h-5 w-5 transition-transform duration-300 ${isActive ? 'scale-110' : 'scale-100'}`} />
              <span className="max-w-full truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}