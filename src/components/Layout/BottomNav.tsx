import { Compass, Map as MapIcon, Fish } from 'lucide-react';

export type AppTab = 'dashboard' | 'map' | 'catches';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const ITEMS: { id: AppTab; label: string; icon: typeof Compass }[] = [
  { id: 'dashboard', label: 'Hoy', icon: Compass },
  { id: 'map', label: 'Mapa', icon: MapIcon },
  { id: 'catches', label: 'Capturas', icon: Fish },
];

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[1500] border-t border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-around py-2">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`flex flex-col items-center gap-1 px-4 py-1 text-xs font-medium transition ${
                isActive ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}