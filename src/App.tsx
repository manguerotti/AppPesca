import { useEffect, useMemo, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { useSpotForecast } from './hooks/useSpotForecast';
import { calculateFishingScore } from './lib/scoring';
import { FishingDashboard } from './components/Dashboard/FishingDashboard';
import { TideChart } from './components/Dashboard/TideChart';
import { HourlyStrip } from './components/Dashboard/HourlyStrip';
import { SpotsMap } from './components/Map/SpotsMap';
import { AddSpotModal } from './components/Map/AddSpotModal';
import { CatchFeed } from './components/CatchLog/CatchFeed';
import { AddCatchModal } from './components/CatchLog/AddCatchModal';
import { BottomNav, type AppTab } from './components/Layout/BottomNav';
import type { CatchLog, Spot } from './types/fishing';

const DEFAULT_SPOTS: Spot[] = [
  {
    id: 'samil',
    name: 'Playa de Samil',
    lat: 42.2098,
    lon: -8.7785,
    type: 'beach',
    facingAngle: 290,
    notes: 'Buen arenal para surfcasting. Mejor con algo de ola y marea subiendo.',
    optimalTide: 'rising',
  },
  {
    id: 'silleiro',
    name: 'Faro de Cabo Silleiro',
    lat: 42.1041,
    lon: -8.8986,
    type: 'rock',
    facingAngle: 270,
    notes: 'Ojo con el mar de fondo fuerte y la pleamar en las piedras bajas.',
    maxSafeWaveHeight: 1.5,
  },
  {
    id: 'bouzas',
    name: 'Espigón de Bouzas',
    lat: 42.2266,
    lon: -8.7582,
    type: 'pier',
    facingAngle: 330,
    notes: 'Cómodo y protegido. Muy buena opción cuando entra suroeste fuerte.',
  },
];

const SPOTS_KEY = 'marea_cana_spots_v1';
const CATCHES_KEY = 'marea_cana_catches_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  const [spots, setSpots] = useState<Spot[]>(() => {
    try {
      const saved = localStorage.getItem(SPOTS_KEY);
      return saved ? (JSON.parse(saved) as Spot[]) : DEFAULT_SPOTS;
    } catch {
      return DEFAULT_SPOTS;
    }
  });

  const [catches, setCatches] = useState<CatchLog[]>(() => {
    try {
      const saved = localStorage.getItem(CATCHES_KEY);
      return saved ? (JSON.parse(saved) as CatchLog[]) : [];
    } catch {
      return [];
    }
  });

  const [selectedSpotId, setSelectedSpotId] = useState<string>(spots[0]?.id ?? 'samil');
  const [selectedHourIso, setSelectedHourIso] = useState<string | null>(null);
  const [isAddSpotOpen, setIsAddSpotOpen] = useState(false);
  const [mapClickLatLng, setMapClickLatLng] = useState<{ lat: number; lon: number } | null>(null);
  const [isAddCatchOpen, setIsAddCatchOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(SPOTS_KEY, JSON.stringify(spots));
  }, [spots]);

  useEffect(() => {
    localStorage.setItem(CATCHES_KEY, JSON.stringify(catches));
  }, [catches]);

  const activeSpot = useMemo(
    () => spots.find((s) => s.id === selectedSpotId) ?? spots[0],
    [spots, selectedSpotId]
  );

  const { forecast, tides, loading, error } = useSpotForecast(activeSpot);

  // Al cambiar de spot o cargar datos, resetear a la primera hora disponible
  useEffect(() => {
    if (forecast.length > 0 && !forecast.some((h) => h.time === selectedHourIso)) {
      setSelectedHourIso(forecast[0].time);
    }
  }, [forecast, selectedHourIso]);

  const currentHourIndex = useMemo(() => {
    const idx = forecast.findIndex((h) => h.time === selectedHourIso);
    return idx >= 0 ? idx : 0;
  }, [forecast, selectedHourIso]);

  const currentHour = forecast[currentHourIndex] ?? null;
  const pressure6hAgo =
    currentHourIndex >= 6 ? forecast[currentHourIndex - 6]?.pressure ?? null : null;

  const score = useMemo(() => {
    if (!activeSpot || !currentHour) return null;
    return calculateFishingScore(activeSpot, currentHour, pressure6hAgo);
  }, [activeSpot, currentHour, pressure6hAgo]);

  const handleAddSpot = (newSpot: Spot) => {
    setSpots((prev) => [...prev, newSpot]);
    setSelectedSpotId(newSpot.id);
    setActiveTab('dashboard');
  };

  const handleAddCatch = (entry: CatchLog) => {
    setCatches((prev) => [entry, ...prev]);
  };

  return (
    <div className="min-h-screen bg-slate-950 pb-24 text-slate-100">
      {/* Cabecera superior con selector de spot */}
      <header className="sticky top-0 z-[1200] border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-white">
              Marea &amp; Caña
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5">
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
            <select
              value={activeSpot?.id ?? ''}
              onChange={(e) => setSelectedSpotId(e.target.value)}
              className="bg-transparent text-xs font-medium text-white outline-none"
            >
              {spots.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {activeTab === 'dashboard' && (
          <>
            {loading && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                Cargando meteo y oleaje...
              </div>
            )}

            {error && !loading && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                {error}
              </div>
            )}

            {!loading && !error && activeSpot && currentHour && score && (
              <>
                <FishingDashboard
                  spot={activeSpot}
                  current={currentHour}
                  score={score}
                />
                {tides && (
                  <TideChart tides={tides} currentTimeIso={currentHour.time} />
                )}
                <HourlyStrip
                  hours={forecast}
                  selectedTime={currentHour.time}
                  onSelectHour={(h) => setSelectedHourIso(h.time)}
                />
              </>
            )}
          </>
        )}

        {activeTab === 'map' && (
          <SpotsMap
            spots={spots}
            selectedSpotId={selectedSpotId}
            onSelectSpot={(spot) => {
              setSelectedSpotId(spot.id);
              setActiveTab('dashboard');
            }}
            onOpenAddSpot={() => setIsAddSpotOpen(true)}
            onMapClick={(lat, lon) => {
              setMapClickLatLng({ lat, lon });
              setIsAddSpotOpen(true);
            }}
          />
        )}

        {activeTab === 'catches' && (
          <CatchFeed
            catches={catches}
            spots={spots}
            onOpenAddCatch={() => setIsAddCatchOpen(true)}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      {isAddSpotOpen && (
        <AddSpotModal
          onClose={() => {
            setIsAddSpotOpen(false);
            setMapClickLatLng(null);
          }}
          onSave={handleAddSpot}
          initialLat={mapClickLatLng?.lat ?? undefined}
          initialLon={mapClickLatLng?.lon ?? undefined}
        />
      )}

      {isAddCatchOpen && currentHour && (
        <AddCatchModal
          spots={spots}
          defaultSpotId={selectedSpotId}
          currentConditions={currentHour}
          onClose={() => setIsAddCatchOpen(false)}
          onSave={handleAddCatch}
        />
      )}
    </div>
  );
}