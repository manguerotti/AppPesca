import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, LogOut, MapPin, Plus, UserRound } from 'lucide-react';
import { useSpotForecast } from './hooks/useSpotForecast';
import { calculateFishingScore } from './lib/scoring';
import { getSolunarData } from './lib/solunar';
import { getCurrentTideTimeKey } from './lib/tide-chart';
import { supabase } from './lib/supabase';
import { FishingDashboard } from './components/Dashboard/FishingDashboard';
import { TideChart } from './components/Dashboard/TideChart';
import { HourlyStrip } from './components/Dashboard/HourlyStrip';
import { WeatherForecast } from './components/Dashboard/WeatherForecast';
import { ForecastDaySelector } from './components/Dashboard/ForecastDaySelector';
import { SpotsMap } from './components/Map/SpotsMap';
import { AddSpotModal } from './components/Map/AddSpotModal';
import { CatchFeed } from './components/CatchLog/CatchFeed';
import { RankingScreen } from './components/Ranking/RankingScreen';
import { PersonalStatsScreen } from './components/Stats/PersonalStatsScreen';
import { ProfileScreen } from './components/Profile/ProfileScreen';
import { getAvatarPath, profileRowToProfile, type ProfileRow, type UserProfile } from './lib/profile';
import { SpotComparisonScreen } from './components/Compare/SpotComparisonScreen';
import { AddCatchModal } from './components/CatchLog/AddCatchModal';
import { AuthModal } from './components/Auth/AuthModal';
import { FishEasterEgg } from './components/FishEasterEgg';
import { BottomNav, type AppTab } from './components/Layout/BottomNav';
import type { CatchLog, Spot, SpotType } from './types/fishing';
import { isUuid } from './lib/catch-validation';
import { getCatchPhotoPath } from './lib/catch-photo';
import { compressImage } from './lib/image-compression';
import { getCachedSignedUrl } from './lib/signed-url-cache';
import { resolveCatchConditions } from './lib/catch-conditions';
import { rankingRowToEntry, type RankingEntry, type RankingRow } from './lib/ranking';
import { latestCatchRowToEntry, sortLatestCatches, type LatestCatch, type LatestCatchRow } from './lib/latest-catches';
import { getNextSelectedSpotId, getSpotCatchCount, getSpotDeletionBlockMessage } from './lib/spot-deletion';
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
  caught_at?: string;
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
    caughtAt: row.caught_at ? row.caught_at.slice(0, 10) : row.created_at.slice(0, 10),
    createdAt: row.created_at,
    conditions: row.conditions as CatchLog['conditions'],
  };
}

async function ensureDefaultSpots(uid: string): Promise<Spot[]> {
  const { data: existing } = await supabase
    .from('spots')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: false });

  if (existing && existing.length > 0) return existing.map(spotRowToSpot);

  const rows = DEFAULT_SPOTS.map((spot) => {
    const withId = { ...spot, id: crypto.randomUUID() };
    return { spot: withId, row: spotToSupabase(withId, uid) };
  });

  const { data, error } = await supabase
    .from('spots')
    .insert(rows.map(({ row }) => row))
    .select('*');

  if (error) {
    console.error('Error creando spots por defecto:', error);
    return DEFAULT_SPOTS;
  }

  return data?.map(spotRowToSpot) ?? rows.map(({ spot }) => spot);
}

async function markSpotsInitialized(): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { spots_initialized: true } });
  if (error) throw error;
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
    caught_at: `${entry.caughtAt}T12:00:00.000Z`,
    conditions: entry.conditions,
    user_id: userId,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [easterEggOpen, setEasterEggOpen] = useState(false);

  const [spots, setSpots] = useState<Spot[]>(DEFAULT_SPOTS);
  const [catches, setCatches] = useState<CatchLog[]>([]);
  const [userId, setUserId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [selectedSpotId, setSelectedSpotId] = useState<string>(() => localStorage.getItem('apppesca-last-spot') ?? spots[0]?.id ?? 'samil');
  useEffect(() => { if (selectedSpotId) localStorage.setItem('apppesca-last-spot', selectedSpotId); }, [selectedSpotId]);
  const [selectedDayKey, setSelectedDayKey] = useState(() => getLocalDateKey(new Date()));
  const [selectedHourIso, setSelectedHourIso] = useState<string | null>(null);
  const [isAddSpotOpen, setIsAddSpotOpen] = useState(false);
  const [editingSpot, setEditingSpot] = useState<Spot | null>(null);
  const [mapClickLatLng, setMapClickLatLng] = useState<{ lat: number; lon: number } | null>(null);
  const [isAddCatchOpen, setIsAddCatchOpen] = useState(false);
  const [editingCatch, setEditingCatch] = useState<CatchLog | null>(null);
  const [editingCatchPhotoUrl, setEditingCatchPhotoUrl] = useState<string | undefined>();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [rankingEntries, setRankingEntries] = useState<RankingEntry[]>([]);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [rankingError, setRankingError] = useState('');
  const [rankingReloadKey, setRankingReloadKey] = useState(0);
  const [latestCatches, setLatestCatches] = useState<LatestCatch[]>([]);
  const [latestLoading, setLatestLoading] = useState(false);
  const [latestError, setLatestError] = useState('');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Cargar datos de Supabase al montar y cuando cambie el usuario
  useEffect(() => {
    let mounted = true;

    async function loadData() {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id ?? null;
      const spotsInitialized = userData.user?.user_metadata?.spots_initialized === true;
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
        const loadedSpots = spotsData.map(spotRowToSpot);
        setSpots(loadedSpots);
        setSelectedSpotId((current) => loadedSpots.some((spot) => spot.id === current)
          ? current
          : loadedSpots[0]?.id ?? '');
        if (!spotsInitialized) void markSpotsInitialized().catch((error) => console.error('Error marcando spots inicializados:', error));
      } else if (spotsInitialized) {
        setSpots([]);
        setSelectedSpotId('');
      } else {
        const initializedSpots = await ensureDefaultSpots(uid);
        if (!mounted) return;
        setSpots(initializedSpots);
        if (initializedSpots[0]?.id) setSelectedSpotId(initializedSpots[0].id);
        void markSpotsInitialized().catch((error) => console.error('Error marcando spots inicializados:', error));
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
      const spotsInitialized = session?.user.user_metadata?.spots_initialized === true;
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
          if (spotsResult.data.length > 0) {
            const loadedSpots = spotsResult.data.map(spotRowToSpot);
            setSpots(loadedSpots);
            setSelectedSpotId((current) => loadedSpots.some((spot) => spot.id === current)
              ? current
              : loadedSpots[0]?.id ?? '');
            if (!spotsInitialized) void markSpotsInitialized().catch((error) => console.error('Error marcando spots inicializados:', error));
          } else if (spotsInitialized) {
            setSpots([]);
            setSelectedSpotId('');
          } else {
            ensureDefaultSpots(uid).then((initializedSpots) => {
              setSpots(initializedSpots);
              if (initializedSpots[0]?.id) setSelectedSpotId(initializedSpots[0].id);
              void markSpotsInitialized().catch((error) => console.error('Error marcando spots inicializados:', error));
            });
          }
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
              if (!data) return;
              const loadedSpots = data.map(spotRowToSpot);
              setSpots(loadedSpots);
              setSelectedSpotId((current) => loadedSpots.some((spot) => spot.id === current)
                ? current
                : loadedSpots[0]?.id ?? '');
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


  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setProfileLoading(true);
    setProfileError('');
    supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle().then(async ({ data, error }) => {
      if (cancelled) return;
      if (error) {
        setProfileError('No se pudo cargar el perfil. Comprueba que la migración de Supabase está aplicada.');
        setProfile(null);
      } else if (data) {
        const loaded = profileRowToProfile(data as ProfileRow);
        if (loaded.avatarPath) {
          loaded.avatarUrl = await getCachedSignedUrl('profile-avatars', loaded.avatarPath) ?? null;
        }
        if (!cancelled) setProfile(loaded);
      } else {
        setProfile({ userId, displayName: 'Anónimo', avatarPath: null, avatarUrl: null });
      }
      if (!cancelled) setProfileLoading(false);
    });
    return () => { cancelled = true; };
  }, [userId]);

  useEffect(() => {
    if (!userId || activeTab !== 'ranking') return;
    let cancelled = false;
    setRankingLoading(true);
    setRankingError('');
    setLatestLoading(true);
    setLatestError('');

    supabase.rpc('get_catch_ranking').then(async ({ data, error: rankingRpcError }) => {
      if (cancelled) return;
      if (rankingRpcError) {
        console.error('Error cargando ranking:', rankingRpcError);
        setRankingEntries([]);
        setRankingError('No se pudo cargar el ranking. Comprueba que la migración de Supabase está aplicada.');
      } else {
        const entries = ((data ?? []) as RankingRow[]).map(rankingRowToEntry);
        await Promise.all(entries.map(async (entry) => {
          if (!entry.avatarPath) return;
          entry.avatarPath = await getCachedSignedUrl('profile-avatars', entry.avatarPath) ?? null;
        }));
        if (!cancelled) setRankingEntries(entries);
      }
      setRankingLoading(false);
    });

    supabase.rpc('get_latest_catches', { max_rows: 50 }).then(async ({ data, error: latestRpcError }) => {
      if (cancelled) return;
      if (latestRpcError) {
        console.error('Error cargando últimas capturas:', latestRpcError);
        setLatestCatches([]);
        setLatestError('No se pudieron cargar las últimas capturas. Comprueba que la migración de Supabase está aplicada.');
      } else {
        const entries = sortLatestCatches(((data ?? []) as LatestCatchRow[]).map(latestCatchRowToEntry));
        await Promise.all(entries.map(async (entry) => {
          if (entry.avatarPath) entry.avatarPath = await getCachedSignedUrl('profile-avatars', entry.avatarPath) ?? null;
        }));
        if (!cancelled) setLatestCatches(entries);
      }
      if (!cancelled) setLatestLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeTab, rankingReloadKey, userId]);

  const activeSpot = useMemo(
    () => spots.find((s) => s.id === selectedSpotId) ?? spots[0],
    [spots, selectedSpotId]
  );

  const spotCatchCounts = useMemo(
    () => Object.fromEntries(spots.map((spot) => [spot.id, getSpotCatchCount(catches, spot.id)])),
    [spots, catches],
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

  const solunar = useMemo(() => {
    if (!activeSpot || !currentHour) return null;
    return getSolunarData(new Date(currentHour.time), activeSpot.lat, activeSpot.lon);
  }, [activeSpot, currentHour]);

  const hourlyScoresByTime = useMemo(() => {
    if (!activeSpot) return {};
    return Object.fromEntries(
      visibleForecastHours.map((hour) => {
        const index = forecast.findIndex((item) => item.time === hour.time);
        const pressure = index >= 6 ? forecast[index - 6]?.pressure ?? null : null;
        const hourSolunar = getSolunarData(new Date(hour.time), activeSpot.lat, activeSpot.lon);
        const hourScore = calculateFishingScore(activeSpot, hour, pressure, {
          solunar: hourSolunar,
          selectedAt: new Date(hour.time),
        });
        return [hour.time, hourScore.total];
      })
    );
  }, [activeSpot, forecast, visibleForecastHours]);

  const score = useMemo(() => {
    if (!activeSpot || !currentHour) return null;
    return calculateFishingScore(activeSpot, currentHour, pressure6hAgo, {
      solunar,
      selectedAt: new Date(currentHour.time),
    });
  }, [activeSpot, currentHour, pressure6hAgo, solunar]);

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

  const handleUpdateSpot = async (updatedSpot: Spot) => {
    if (!userId) throw new Error('Inicia sesión para editar un spot.');
    if (!isUuid(updatedSpot.id)) throw new Error('Este spot no tiene un identificador válido.');
    const { data, error } = await supabase
      .from('spots')
      .update(spotToSupabase(updatedSpot, userId))
      .eq('id', updatedSpot.id)
      .eq('user_id', userId)
      .select('*');
    if (error) throw new Error(`No se pudo actualizar el spot: ${error.message}`);
    if (!data || data.length === 0) throw new Error('No se encontró el spot o no tienes permiso para editarlo.');
    const savedSpot = spotRowToSpot(data[0] as SpotRow);
    setSpots((prev) => prev.map((spot) => spot.id === savedSpot.id ? savedSpot : spot));
    setSelectedSpotId(savedSpot.id);
  };

  const handleDeleteSpot = async (spot: Spot) => {
    if (!userId) throw new Error('Inicia sesión para borrar un spot.');
    if (!isUuid(spot.id)) throw new Error('Este spot no tiene un identificador válido. Recarga la aplicación e inténtalo de nuevo.');

    const { count, error: countError } = await supabase
      .from('catches')
      .select('id', { count: 'exact', head: true })
      .eq('spot_id', spot.id)
      .eq('user_id', userId);
    if (countError) throw new Error(`No se pudo comprobar si el spot tiene capturas: ${countError.message}`);
    if ((count ?? 0) > 0) throw new Error(getSpotDeletionBlockMessage(count ?? 0));

    try {
      await markSpotsInitialized();
    } catch (error) {
      throw new Error(`No se pudo preparar el borrado del spot: ${error instanceof Error ? error.message : 'error desconocido'}`);
    }

    const { data, error } = await supabase
      .from('spots')
      .delete()
      .eq('id', spot.id)
      .eq('user_id', userId)
      .select('id');
    if (error) throw new Error(`No se pudo borrar el spot: ${error.message}`);
    if (!data || data.length === 0) throw new Error('No se encontró el spot o no tienes permiso para borrarlo.');

    setSelectedSpotId((current) => getNextSelectedSpotId(spots, spot.id, current));
    setSpots((prev) => prev.filter((item) => item.id !== spot.id));
  };

  const handleAddCatch = async (entry: CatchLog, originalPhoto?: File) => {
    const photo = originalPhoto ? await compressImage(originalPhoto) : undefined;
    if (!userId) throw new Error('Inicia sesión para registrar una captura.');
    if (!isUuid(entry.spotId)) {
      throw new Error('El lugar seleccionado no tiene un identificador válido. Recarga la aplicación e inténtalo de nuevo.');
    }

    const spot = spots.find((item) => item.id === entry.spotId);
    const capturedAt = entry.conditions.capturedAt ? new Date(entry.conditions.capturedAt) : new Date();
    const conditions = spot ? await resolveCatchConditions(spot, capturedAt) : entry.conditions;
    const entryWithId = { ...entry, conditions, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    let photoPath: string | undefined;

    if (photo) {
      photoPath = getCatchPhotoPath(userId, entryWithId.id, photo);
      const { error: uploadError } = await supabase.storage
        .from('catch-photos')
        .upload(photoPath, photo, { contentType: photo.type, upsert: false });
      if (uploadError) throw new Error(`No se pudo subir la foto: ${uploadError.message}`);
    }

    const entryToSave = { ...entryWithId, photoUrl: photoPath };
    const { error } = await supabase.from('catches').insert([catchLogToSupabase(entryToSave, userId)]);
    if (error) {
      if (photoPath) await supabase.storage.from('catch-photos').remove([photoPath]);
      throw new Error(`No se pudo guardar la captura: ${error.message}`);
    }

    setCatches((prev) => [entryToSave, ...prev]);
  };

  const handleUpdateCatch = async (entry: CatchLog, originalPhoto?: File, removeExistingPhoto = false) => {
    const photo = originalPhoto ? await compressImage(originalPhoto) : undefined;
    if (!userId) throw new Error('Inicia sesión para editar una captura.');
    if (!isUuid(entry.spotId)) throw new Error('El lugar seleccionado no tiene un identificador válido.');

    let nextPhotoUrl = editingCatch?.photoUrl ?? entry.photoUrl;

    if (photo) {
      const photoPath = getCatchPhotoPath(userId, entry.id, photo);
      const { error: uploadError } = await supabase.storage
        .from('catch-photos')
        .upload(photoPath, photo, { contentType: photo.type, upsert: false });
      if (uploadError) throw new Error(`No se pudo subir la nueva foto: ${uploadError.message}`);
      nextPhotoUrl = photoPath;
    } else if (removeExistingPhoto) {
      nextPhotoUrl = undefined;
    }

    const spot = spots.find((item) => item.id === entry.spotId);
    const capturedAt = entry.conditions.capturedAt ? new Date(entry.conditions.capturedAt) : new Date();
    const unchangedMoment =
      editingCatch?.spotId === entry.spotId &&
      editingCatch?.caughtAt === entry.caughtAt &&
      editingCatch?.conditions?.capturedAt === entry.conditions.capturedAt;
    const conditions = unchangedMoment
      ? editingCatch.conditions
      : spot
        ? await resolveCatchConditions(spot, capturedAt)
        : entry.conditions;
    const updatedEntry = {
      ...entry,
      conditions,
      photoUrl: nextPhotoUrl,
      caughtAt: entry.caughtAt,
      createdAt: editingCatch?.createdAt ?? entry.createdAt,
    };

    const { error } = await supabase
      .from('catches')
      .update(catchLogToSupabase(updatedEntry, userId))
      .eq('id', entry.id)
      .eq('user_id', userId);

    if (error) {
      if (photo && nextPhotoUrl !== editingCatch?.photoUrl) {
        await supabase.storage.from('catch-photos').remove([nextPhotoUrl!]);
      }
      throw new Error(`No se pudo actualizar la captura: ${error.message}`);
    }

    if (photo && editingCatch?.photoUrl && editingCatch.photoUrl !== nextPhotoUrl) {
      await supabase.storage.from('catch-photos').remove([editingCatch.photoUrl]);
    }
    if (removeExistingPhoto && editingCatch?.photoUrl) {
      await supabase.storage.from('catch-photos').remove([editingCatch.photoUrl]);
    }

    setCatches((prev) => prev.map((item) => item.id === entry.id ? updatedEntry : item));
  };

  const handleDeleteCatch = async (catchId: string) => {
    if (!userId) throw new Error('Inicia sesión para borrar una captura.');

    const item = catches.find((entry) => entry.id === catchId);
    if (!item) return;

    const { error } = await supabase.from('catches').delete().eq('id', catchId).eq('user_id', userId);
    if (error) throw new Error(`No se pudo borrar la captura: ${error.message}`);

    if (item.photoUrl) {
      const { error: storageError } = await supabase.storage.from('catch-photos').remove([item.photoUrl]);
      if (storageError) console.error('Error borrando la foto:', storageError);
    }

    setCatches((prev) => prev.filter((entry) => entry.id !== catchId));
  };

  const handleSaveProfile = async (displayName: string, originalAvatar?: File, removeAvatar = false) => {
    const avatar = originalAvatar ? await compressImage(originalAvatar, 512, 0.85) : undefined;
    if (!userId) throw new Error('Inicia sesión para guardar tu perfil.');
    let avatarPath = removeAvatar ? null : profile?.avatarPath ?? null;
    let uploadedPath: string | null = null;
    if (avatar) {
      uploadedPath = getAvatarPath(userId, avatar, crypto.randomUUID());
      const { error: uploadError } = await supabase.storage.from('profile-avatars').upload(uploadedPath, avatar, { upsert: false });
      if (uploadError) throw new Error(`No se pudo subir el avatar: ${uploadError.message}`);
      avatarPath = uploadedPath;
    }
    const { data, error } = await supabase
      .from('profiles')
      .upsert({ user_id: userId, display_name: displayName, avatar_path: avatarPath, updated_at: new Date().toISOString() })
      .select('*')
      .single();
    if (error) {
      if (uploadedPath) await supabase.storage.from('profile-avatars').remove([uploadedPath]);
      throw new Error(`No se pudo guardar el perfil: ${error.message}`);
    }
    const saved = profileRowToProfile(data as ProfileRow);
    if (saved.avatarPath) {
      saved.avatarUrl = await getCachedSignedUrl('profile-avatars', saved.avatarPath) ?? null;
    }
    if (profile?.avatarPath && profile.avatarPath !== saved.avatarPath) {
      await supabase.storage.from('profile-avatars').remove([profile.avatarPath]);
    }
    setProfile(saved);
    setProfileError('');
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert('Error al cerrar la sesión: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 pb-32 text-slate-100">
      {easterEggOpen && <FishEasterEgg onClose={() => setEasterEggOpen(false)} />}
      {/* Cabecera superior con selector de spot */}
      <header className="sticky top-0 z-[1200] px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 rounded-full border border-slate-700/70 bg-slate-950/65 px-4 py-2.5 shadow-2xl shadow-black/40 backdrop-blur-2xl">
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Marea & Caña" onClick={() => setEasterEggOpen(true)} className="shrink-0 rounded-full transition hover:scale-105 active:scale-95"><img src="/header-logo.png" alt="" className="h-9 w-auto" /></button>
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1.5 sm:flex-none">
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
            <select
              value={activeSpot?.id ?? ''}
              onChange={(e) => setSelectedSpotId(e.target.value)}
              disabled={spots.length === 0}
              aria-label="Spot seleccionado"
              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white outline-none disabled:text-slate-400"
            >
              {spots.length === 0 && <option value="" className="bg-slate-900 text-white">Sin spots</option>}
              {spots.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {userId ? (
            <div className="flex shrink-0 items-center gap-2.5">
              <button type="button" onClick={() => setActiveTab('profile')} aria-label="Perfil" title="Perfil" className="rounded-full bg-sky-500/20 p-2 text-sky-300 hover:bg-sky-500/35 hover:text-sky-100"><UserRound className="h-4 w-4" /></button>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Salir" title="Salir" className="rounded-full bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4" /></button>
            </div>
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

      <main key={activeTab} className="tab-panel-enter mx-auto max-w-2xl space-y-4 px-4 pt-4">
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
            {spots.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center">
                <MapPin className="mx-auto h-6 w-6 text-sky-400" />
                <h1 className="mt-3 text-base font-bold text-white">Todavía no tienes spots</h1>
                <p className="mt-1 text-sm text-slate-400">Crea tu primer spot para ver su previsión de pesca.</p>
                <button
                  type="button"
                  onClick={() => setIsAddSpotOpen(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                >
                  <Plus className="h-4 w-4" /> Nuevo spot
                </button>
              </div>
            )}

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

            {spots.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('compare')}
                className="w-full rounded-2xl border border-sky-500/40 bg-sky-500/10 px-4 py-3 text-left text-sm font-semibold text-sky-200"
              >
                ¿Dónde voy hoy? Compara tus spots por índice →
              </button>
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
                <HourlyStrip
                  hours={visibleForecastHours}
                  selectedTime={currentHour.time}
                  onSelectHour={(hour) => setSelectedHourIso(hour.time)}
                  scoresByTime={hourlyScoresByTime}
                />
                <FishingDashboard
                  spot={activeSpot}
                  current={currentHour}
                  score={score}
                  solunar={solunar}
                  scoreLoading={tidesLoading}
                />
                <WeatherForecast forecast={forecast} selectedHour={currentHour} />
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
              </>
            )}
          </>
        )}

        {!loading && userId && activeTab === 'compare' && (
          <SpotComparisonScreen
            spots={spots}
            onBack={() => setActiveTab('dashboard')}
            onSelectSpot={(spot, timeKey) => {
              setSelectedSpotId(spot.id);
              setSelectedDayKey(timeKey.slice(0, 10));
              setSelectedHourIso(timeKey);
              setActiveTab('dashboard');
            }}
          />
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
            onDeleteSpot={handleDeleteSpot}
            onEditSpot={(spot) => { setEditingSpot(spot); setIsAddSpotOpen(true); }}
            spotCatchCounts={spotCatchCounts}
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
            onOpenAddCatch={() => { setEditingCatch(null); setIsAddCatchOpen(true); }}
            currentUserId={userId}
            currentDisplayName={(profile?.displayName && profile.displayName !== 'Anónimo' ? profile.displayName : rankingEntries.find((entry) => entry.userId === userId)?.displayName) ?? catches[0]?.author ?? 'Anónimo'}
            onDeleteCatch={handleDeleteCatch}
            onEditCatch={(catchItem) => {
              setEditingCatch(catchItem);
              setEditingCatchPhotoUrl(undefined);
              setIsAddCatchOpen(true);
              if (catchItem.photoUrl) {
                void getCachedSignedUrl('catch-photos', catchItem.photoUrl).then(setEditingCatchPhotoUrl);
              }
            }}
          />
        )}

        {!loading && userId && activeTab === 'stats' && (
          <PersonalStatsScreen catches={catches} spots={spots} />
        )}

        {!loading && userId && activeTab === 'profile' && (
          <ProfileScreen profile={profile} loading={profileLoading} error={profileError} onSave={handleSaveProfile} />
        )}

        {!loading && userId && activeTab === 'ranking' && (
          <RankingScreen
            entries={rankingEntries}
            currentUserId={userId}
            loading={rankingLoading}
            error={rankingError}
            onRetry={() => setRankingReloadKey((key) => key + 1)}
            latestCatches={latestCatches}
            latestLoading={latestLoading}
            latestError={latestError}
            currentDisplayName={(profile?.displayName && profile.displayName !== 'Anónimo' ? profile.displayName : rankingEntries.find((entry) => entry.userId === userId)?.displayName) ?? catches[0]?.author ?? 'Anónimo'}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      {isAuthOpen && <AuthModal onClose={() => setIsAuthOpen(false)} />}

      {isAddSpotOpen && (
        <AddSpotModal
          onClose={() => {
            setIsAddSpotOpen(false);
            setEditingSpot(null);
            setMapClickLatLng(null);
          }}
          onSave={editingSpot ? handleUpdateSpot : handleAddSpot}
          initialSpot={editingSpot ?? undefined}
          initialLat={mapClickLatLng?.lat ?? undefined}
          initialLon={mapClickLatLng?.lon ?? undefined}
        />
      )}

      {isAddCatchOpen && currentHour && (
        <AddCatchModal
          spots={spots}
          defaultSpotId={selectedSpotId}
          currentConditions={currentHour}
          initialCatch={editingCatch ?? undefined}
          initialPhotoUrl={editingCatchPhotoUrl}
          onClose={() => { setIsAddCatchOpen(false); setEditingCatch(null); setEditingCatchPhotoUrl(undefined); }}
          onSave={editingCatch ? handleUpdateCatch : handleAddCatch}
        />
      )}
    </div>
  );
}
