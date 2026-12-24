import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { useSpotForecast } from './hooks/useSpotForecast';
import { calculateFishingScore } from './lib/scoring';
import { getCurrentTideTimeKey } from './lib/tide-chart';
import { supabase, getCurrentUserId } from './lib/supabase';
import { FishingDashboard } from './components/Dashboard/FishingDashboard';
import { TideChart } from './components/Dashboard/TideChart';
import { HourlyStrip } from './components/Dashboard/HourlyStrip';
import { ForecastDaySelector } from './components/Dashboard/ForecastDaySelector';
import { SpotsMap } from './components/Map/SpotsMap';
import { AddSpotModal } from './components/Map/AddSpotModal';
import { CatchFeed } from './components/CatchLog/CatchFeed';
import { AddCatchModal } from './components/CatchLog/AddCatchModal';
import { AuthModal } from './components/Auth/AuthModal';
import { BottomNav, type AppTab } from './components/Layout/BottomNav';
import type { CatchLog, Spot, SpotType } from './types/fishing';
import {
  getForecastDayKeys,
  getForecastHoursForDay,
  getInitialForecastHour,
  getLocalDateKey,
  getVisibleForecastHours,
} from './lib/forecast-selection';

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

type SpotRow = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: string;
  facing_angle: number;
  notes: string | null;
  optimal_tide: string | null;
  max_safe_wave_height: number | null;
  created_at: string;
  user_id: string;
};

type CatchRow = {
  id: string;
  spot_id: string;
  author: string;
  species: string;
  weight_kg: number | null;
  length_cm: number | null;
  bait_or_lure: string;
  photo_url: string | null;
  created_at: string;
  conditions: unknown;
  user_id: string;
};

function spotRowToSpot(row: SpotRow): Spot {
  return {
    id: row.id,
    name: row.name,
    lat: row.lat,
    lon: row.lon,
    type: row.type as SpotType,
    facingAngle: row.facing_angle,
    notes: row.notes ?? undefined,
    optimalTide: row.optimal_tide as Spot['optimalTide'] | undefined,
    maxSafeWaveHeight: row.max_safe_wave_height ?? undefined,
  };
}

function spotToSupabase(spot: Spot, userId: string): Omit<SpotRow, 'created_at'> {
  return {
    id: spot.id,
    name: spot.name,
    lat: spot.lat,
    lon: spot.lon,
    type: spot.type,
    facing_angle: spot.facingAngle,
    notes: spot.notes ?? null,
    optimal_tide: spot.optimalTide ?? null,
    max_safe_wave_height: spot.maxSafeWaveHeight ?? null,
    user_id: userId,
  };
}

function catchRowToCatchLog(row: CatchRow): CatchLog {
  return {
    id: row.id,
    spotId: row.spot_id,
    author: row.author,
    species: row.species,
    weightKg: row.weight_kg ?? undefined,
    lengthCm: row.length_cm ?? undefined,
    baitOrLure: row.bait_or_lure,
    photoUrl: row.photo_url ?? undefined,
    createdAt: row.created_at,
    conditions: row.conditions as CatchLog['conditions'],
  };
}

function catchLogToSupabase(entry: CatchLog, userId: string): Omit<CatchRow, 'created_at'> {
  return {
    id: entry.id,
    spot_id: entry.spotId,
    author: entry.author,
    species: entry.species,
    weight_kg: entry.weightKg ?? null,
    length_cm: entry.lengthCm ?? null,
    bait_or_lure: entry.baitOrLure,
    photo_url: entry.photoUrl ?? null,
    conditions: entry.conditions,
    user_id: userId,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  const [spots, setSpots] = useState<Spot[]>(DEFAULT_SPOTS);
  const [catches, setCatches] = useState<CatchLog[]>([]);
  const [userId, setUserId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [selectedSpotId, setSelectedSpotId] = useState<string>(spots[0]?.id ?? 'samil');
  const [selectedDayKey, setSelectedDayKey] = useState(() => getLocalDateKey(new Date()));
  const [selectedHourIso, setSelectedHourIso] = useState<string | null>(null);
  const [isAddSpotOpen, setIsAddSpotOpen] = useState(false);
  const [mapClickLatLng, setMapClickLatLng] = useState<{ lat: number; lon: number } | null>(null);
  const [isAddCatchOpen, setIsAddCatchOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Cargar datos de Supabase al montar y cuando cambie el usuario
  useEffect(() => {
    let mounted = true;

    async function loadData() {
      const uid = await getCurrentUserId();
      if (!mounted) return;

      setUserId(uid ?? '');
      setLoading(false);

      if (!uid) {
        setSpots(DEFAULT_SPOTS);
        setCatches([]);
        return;
      }

      // Cargar spots
      const { data: spotsData, error: spotsError } = await supabase
        .from('spots')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false });

      if (!mounted) return;
      if (spotsError) {
        console.error('Error cargando spots:', spotsError);
        setSpots(DEFAULT_SPOTS);
      } else if (spotsData && spotsData.length > 0) {
        setSpots(spotsData.map(spotRowToSpot));
      } else {
        setSpots(DEFAULT_SPOTS);
      }

      // Cargar catches
      const { data: catchesData, error: catchesError } = await supabase
        .from('catches')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false });

      if (!mounted) return;
      if (catchesError) {
        console.error('Error cargando catches:', catchesError);
        setCatches([]);
      } else if (catchesData) {
        setCatches(catchesData.map(catchRowToCatchLog));
      }

      setLoading(false);
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  // Mantener el estado de sesión sincronizado después de iniciar sesión
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const uid = session?.user.id ?? '';
      setUserId(uid);
      setLoading(false);

      if (!uid) {
        setSpots(DEFAULT_SPOTS);
        setCatches([]);
        return;
      }

      Promise.all([
        supabase
          .from('spots')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false }),
        supabase
          .from('catches')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false }),
      ]).then(([spotsResult, catchesResult]) => {
        if (spotsResult.data) {
          setSpots(spotsResult.data.length > 0
            ? spotsResult.data.map(spotRowToSpot)
            : DEFAULT_SPOTS);
        }
        if (catchesResult.data) {
          setCatches(catchesResult.data.map(catchRowToCatchLog));
        }
        if (spotsResult.error) console.error('Error cargando spots:', spotsResult.error);
        if (catchesResult.error) console.error('Error cargando catches:', catchesResult.error);
      });
    });

    return () => data.subscription.unsubscribe();
  }, []);

  // Escuchar cambios en tiempo real en spots
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('spots-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'spots',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          // Recargar spots cuando cambien
          supabase
            .from('spots')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .then(({ data }) => {
              if (data) setSpots(data.map(spotRowToSpot));
            });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  // Escuchar cambios en tiempo real en catches
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('catches-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'catches',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          supabase
            .from('catches')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .then(({ data }) => {
              if (data) setCatches(data.map(catchRowToCatchLog));
            });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);


  const activeSpot = useMemo(
    () => spots.find((s) => s.id === selectedSpotId) ?? spots[0],
    [spots, selectedSpotId]
  );

  const {
    forecast,
    tides,
    loading: forecastLoading,
    tidesLoading,
    error,
  } = useSpotForecast(activeSpot);
  const tideChartCurrentTime = getCurrentTideTimeKey(new Date());
  const forecastDays = useMemo(() => getForecastDayKeys(forecast), [forecast]);
  const selectedDayHours = useMemo(
    () => getForecastHoursForDay(forecast, selectedDayKey),
    [forecast, selectedDayKey]
  );
  const visibleForecastHours = useMemo(
    () => getVisibleForecastHours(forecast, selectedDayKey),
    [forecast, selectedDayKey]
  );

  useEffect(() => {
    if (forecastDays.length === 0 || forecastDays.includes(selectedDayKey)) return;

    const todayKey = getLocalDateKey(new Date());
    setSelectedDayKey(forecastDays.includes(todayKey) ? todayKey : forecastDays[0]);
    setSelectedHourIso(null);
  }, [forecastDays, selectedDayKey]);

  useEffect(() => {
    if (selectedDayHours.length === 0) return;
    if (!selectedDayHours.some((hour) => hour.time === selectedHourIso)) {
      const initialHour = getInitialForecastHour(forecast, selectedDayKey);
      if (initialHour) {
        const initialDayKey = initialHour.time.slice(0, 10);
        if (initialDayKey !== selectedDayKey) setSelectedDayKey(initialDayKey);
        setSelectedHourIso(initialHour.time);
      }
    }
  }, [forecast, selectedDayHours, selectedDayKey, selectedHourIso]);

  const currentHourIndex = useMemo(
    () => forecast.findIndex((hour) => hour.time === selectedHourIso),
    [forecast, selectedHourIso]
  );
  const currentHour = selectedDayHours.find((hour) => hour.time === selectedHourIso) ?? null;
  const pressure6hAgo =
    currentHourIndex >= 6 ? forecast[currentHourIndex - 6]?.pressure ?? null : null;

  const score = useMemo(() => {
    if (!activeSpot || !currentHour) return null;
    return calculateFishingScore(activeSpot, currentHour, pressure6hAgo);
  }, [activeSpot, currentHour, pressure6hAgo]);

  const handleAddSpot = async (newSpot: Spot) => {
    if (!userId) return;

    const spotWithId = { ...newSpot, id: crypto.randomUUID() };
    setSpots((prev) => [...prev, spotWithId]);
    setSelectedSpotId(spotWithId.id);
    setActiveTab('dashboard');

    // Guardar en Supabase
    const { error } = await supabase.from('spots').insert([spotToSupabase(spotWithId, userId)]);
    if (error) {
      console.error('Error guardando spot:', error);
    }
  };

  const handleAddCatch = async (entry: CatchLog) => {
    if (!userId) return;

    const entryWithId = { ...entry, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    setCatches((prev) => [entryWithId, ...prev]);

    // Guardar en Supabase
    const { error } = await supabase.from('catches').insert([catchLogToSupabase(entryWithId, userId)]);
    if (error) {
      console.error('Error guardando catch:', error);
    }
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert('Error al cerrar la sesión: ' + error.message);
    }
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

          {userId ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cerrar sesión
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAuthOpen(true)}
              className="text-xs bg-sky-500/20 text-sky-400 px-2 py-1 rounded hover:bg-sky-500/40"
            >
              Iniciar sesión
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {loading && userId === '' && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            Iniciando sesión y cargando datos...
          </div>
        )}

        {!loading && userId === '' && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            Inicia sesión para usar la app compartida.
          </div>
        )}

        {!loading && userId && activeTab === 'dashboard' && (
          <>
            {forecastLoading && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                Cargando meteo y oleaje...
              </div>
            )}

            {error && !forecastLoading && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                {error}
              </div>
            )}

            {!forecastLoading && forecastDays.length > 0 && (
              <ForecastDaySelector
                days={forecastDays}
                selectedDayKey={selectedDayKey}
                onSelectDay={(dayKey) => {
                  setSelectedDayKey(dayKey);
                  setSelectedHourIso(null);
                }}
              />
            )}

            {!loading && !error && activeSpot && currentHour && score && (
              <>
                <FishingDashboard
                  spot={activeSpot}
                  current={currentHour}
                  score={score}
                  scoreLoading={tidesLoading}
                />
                {tidesLoading ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-400">
                    Cargando mareas...
                  </div>
                ) : tides ? (
                  <TideChart
                    key={activeSpot.id}
                    tides={tides}
                    currentTimeIso={tideChartCurrentTime}
                  />
                ) : null}
                <HourlyStrip
                  hours={visibleForecastHours}
                  selectedTime={currentHour.time}
                  onSelectHour={(hour) => setSelectedHourIso(hour.time)}
                />
              </>
            )}
          </>
        )}

        {!loading && userId && activeTab === 'map' && (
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

        {!loading && userId && activeTab === 'catches' && (
          <CatchFeed
            catches={catches}
            spots={spots}
            onOpenAddCatch={() => setIsAddCatchOpen(true)}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      {isAuthOpen && <AuthModal onClose={() => setIsAuthOpen(false)} />}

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
