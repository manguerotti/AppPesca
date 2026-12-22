import { useEffect, useState } from 'react';
import { fetchWeatherForecast } from '../api/openMeteo';
import { fetchMarineForecast } from '../api/marine';
import { fetchTides, type TideData } from '../api/tides';
import type { ForecastHour, Spot } from '../types/fishing';

interface UseSpotForecastResult {
  forecast: ForecastHour[];
  tides: TideData | null;
  loading: boolean;
  error: string | null;
}

export function useSpotForecast(spot: Spot | undefined): UseSpotForecastResult {
  const [forecast, setForecast] = useState<ForecastHour[]>([]);
  const [tides, setTides] = useState<TideData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!spot) return;

    const controller = new AbortController();
    const { signal } = controller;

    async function loadData(activeSpot: Spot) {
      setLoading(true);
      setError(null);

      try {
        const [weather, marine, tideData] = await Promise.all([
          fetchWeatherForecast(activeSpot.lat, activeSpot.lon, 3, signal),
          fetchMarineForecast(activeSpot.lat, activeSpot.lon, 3, signal),
          fetchTides(activeSpot.lat, activeSpot.lon, new Date(), signal),
        ]);

        // Indexar marine y mareas por timestamp ISO (YYYY-MM-DDTHH:MM)
        const marineByTime = new Map(marine.map((m) => [m.time.slice(0, 13), m]));
        const tideByTime = new Map(tideData.hourly.map((t) => [t.time.slice(0, 13), t]));

        const merged: ForecastHour[] = weather.map((w) => {
          const key = w.time.slice(0, 13);
          const m = marineByTime.get(key);
          const t = tideByTime.get(key);

          return {
            ...w,
            waveHeight: m?.waveHeight ?? null,
            waveDirection: m?.waveDirection ?? null,
            wavePeriod: m?.wavePeriod ?? null,
            swellHeight: m?.swellHeight ?? null,
            swellPeriod: m?.swellPeriod ?? null,
            seaSurfaceTemp: m?.seaSurfaceTemp ?? null,
            tideHeight: t?.height ?? null,
            tideState: t?.state ?? null,
          };
        });

        setForecast(merged);
        setTides(tideData);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError((err as Error).message || 'Error al cargar la previsión');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    loadData(spot);

    return () => controller.abort();
  }, [spot?.id, spot?.lat, spot?.lon]);

  return { forecast, tides, loading, error };
}