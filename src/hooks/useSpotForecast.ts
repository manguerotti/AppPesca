import { useEffect, useMemo, useState } from 'react';
import { fetchWeatherForecast } from '../api/openMeteo';
import { fetchMarineForecast } from '../api/marine';
import { fetchTides, type TideData } from '../api/tides';
import type { ForecastHour, Spot } from '../types/fishing';

interface UseSpotForecastResult {
  forecast: ForecastHour[];
  tides: TideData | null;
  loading: boolean;
  tidesLoading: boolean;
  error: string | null;
}

export function useSpotForecast(
  spot: Spot | undefined,
  selectedDateKey: string
): UseSpotForecastResult {
  const [forecastBase, setForecastBase] = useState<ForecastHour[]>([]);
  const [tides, setTides] = useState<TideData | null>(null);
  const [loading, setLoading] = useState(false);
  const [tidesLoading, setTidesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!spot) {
      setForecastBase([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    async function loadForecast(activeSpot: Spot) {
      setLoading(true);
      setError(null);
      setForecastBase([]);

      try {
        const [weather, marine] = await Promise.all([
          fetchWeatherForecast(activeSpot.lat, activeSpot.lon, 3, signal),
          fetchMarineForecast(activeSpot.lat, activeSpot.lon, 3, signal),
        ]);
        const marineByTime = new Map(marine.map((hour) => [hour.time.slice(0, 13), hour]));

        setForecastBase(
          weather.map((hour) => {
            const marineHour = marineByTime.get(hour.time.slice(0, 13));
            return {
              ...hour,
              waveHeight: marineHour?.waveHeight ?? null,
              waveDirection: marineHour?.waveDirection ?? null,
              wavePeriod: marineHour?.wavePeriod ?? null,
              swellHeight: marineHour?.swellHeight ?? null,
              swellPeriod: marineHour?.swellPeriod ?? null,
              seaSurfaceTemp: marineHour?.seaSurfaceTemp ?? null,
              tideHeight: null,
              tideState: null,
            };
          })
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError((err as Error).message || 'Error al cargar la previsión');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    void loadForecast(spot);
    return () => controller.abort();
  }, [spot?.id, spot?.lat, spot?.lon]);

  useEffect(() => {
    if (!spot || !selectedDateKey) {
      setTides(null);
      setTidesLoading(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    setTides(null);
    setTidesLoading(true);

    void fetchTides(spot.lat, spot.lon, selectedDateKey, signal)
      .then((data) => {
        if (!signal.aborted) setTides(data);
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== 'AbortError' && !signal.aborted) {
          setError((err as Error).message || 'Error al cargar las mareas');
        }
      })
      .finally(() => {
        if (!signal.aborted) setTidesLoading(false);
      });

    return () => controller.abort();
  }, [spot?.id, spot?.lat, spot?.lon, selectedDateKey]);

  const forecast = useMemo(() => {
    const tideByTime = new Map(tides?.hourly.map((hour) => [hour.time.slice(0, 13), hour]) ?? []);
    return forecastBase.map((hour) => {
      const tide = tideByTime.get(hour.time.slice(0, 13));
      return {
        ...hour,
        tideHeight: tide?.height ?? null,
        tideState: tide?.state ?? null,
      };
    });
  }, [forecastBase, tides]);

  return { forecast, tides, loading, tidesLoading, error };
}
