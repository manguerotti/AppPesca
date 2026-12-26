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
  return (
    <nav aria-label="Navegación principal" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[1500] mx-auto max-w-2xl rounded-full border border-slate-700/70 bg-slate-950/65 shadow-2xl shadow-black/50 backdrop-blur-2xl">
      <div className="flex items-center justify-around gap-1 p-1.5">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-2 text-[11px] font-medium transition-all duration-300 ease-out active:scale-95 ${
                isActive
                  ? 'bg-sky-500 text-white shadow-lg shadow-sky-950/40'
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