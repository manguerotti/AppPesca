import { useEffect, useMemo, useState } from 'react';
import { fetchWeatherForecast } from '../api/openMeteo';
import { fetchMarineForecast } from '../api/marine';
import { fetchTidesRange, type TideData } from '../api/tides';
import { getLocalDateKey } from '../lib/forecast-selection';
import type { ForecastHour, Spot } from '../types/fishing';

interface UseSpotForecastResult {
  forecast: ForecastHour[];
  tides: TideData | null;
  loading: boolean;
  tidesLoading: boolean;
  error: string | null;
}

export function useSpotForecast(spot: Spot | undefined): UseSpotForecastResult {
  const [forecastBase, setForecastBase] = useState<ForecastHour[]>([]);
  const [tideResult, setTideResult] = useState<{ spotId: string; data: TideData | null }>({
    spotId: '',
    data: null,
  });
  const tides = spot?.id === tideResult.spotId ? tideResult.data : null;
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
              tideCoefficient: null,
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
    if (!spot) {
      setTideResult({ spotId: '', data: null });
      setTidesLoading(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const startDateKey = getLocalDateKey(new Date());
    setTideResult({ spotId: spot.id, data: null });
    setTidesLoading(true);

    void fetchTidesRange(spot.lat, spot.lon, startDateKey, signal)
      .then((data) => {
        if (!signal.aborted) setTideResult({ spotId: spot.id, data });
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
  }, [spot?.id, spot?.lat, spot?.lon]);

  const forecast = useMemo(() => {
    const tideByTime = new Map(tides?.hourly.map((hour) => [hour.time.slice(0, 13), hour]) ?? []);
    const coefficientByDate = new Map(
      tides?.events
        .filter((event) => event.coefficient !== undefined)
        .map((event) => [event.time.slice(0, 10), event.coefficient]) ?? []
    );
    return forecastBase.map((hour) => {
      const tide = tideByTime.get(hour.time.slice(0, 13));
      return {
        ...hour,
        tideHeight: tide?.height ?? null,
        tideState: tide?.state ?? null,
        tideCoefficient: coefficientByDate.get(hour.time.slice(0, 10)) ?? null,
      };
    });
  }, [forecastBase, tides]);

  return { forecast, tides, loading, tidesLoading, error };
}
