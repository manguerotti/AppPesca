import type { MarineHour } from '../api/marine';
import type { WeatherHour } from '../api/openMeteo';
import type { TideData } from '../api/tides';
import type { FishingScore, ForecastHour, Spot } from '../types/fishing';
import { calculateFishingScore } from './scoring';
import { getSolunarData } from './solunar';

export interface SpotForecastData {
  spot: Spot;
  weather: WeatherHour[];
  marine: MarineHour[];
  tides: TideData | null;
}

export interface SpotComparison {
  spot: Spot;
  hour: ForecastHour;
  score: FishingScore;
}

export function buildForecastHour(
  data: SpotForecastData,
  timeKey: string
): { hour: ForecastHour; pressure6hAgo: number | null } | null {
  const hourIndex = data.weather.findIndex((hour) => hour.time.slice(0, 13) === timeKey.slice(0, 13));
  if (hourIndex < 0) return null;
  const weather = data.weather[hourIndex];
  const marine = data.marine.find((hour) => hour.time.slice(0, 13) === timeKey.slice(0, 13));
  const tide = data.tides?.hourly.find((hour) => hour.time.slice(0, 13) === timeKey.slice(0, 13));
  const coefficient = data.tides?.events.find(
    (event) => event.time.slice(0, 10) === timeKey.slice(0, 10) && event.coefficient !== undefined
  )?.coefficient;

  return {
    hour: {
      ...weather,
      waveHeight: marine?.waveHeight ?? null,
      waveDirection: marine?.waveDirection ?? null,
      wavePeriod: marine?.wavePeriod ?? null,
      swellHeight: marine?.swellHeight ?? null,
      swellPeriod: marine?.swellPeriod ?? null,
      seaSurfaceTemp: marine?.seaSurfaceTemp ?? null,
      tideHeight: tide?.height ?? null,
      tideState: tide?.state ?? null,
      tideCoefficient: coefficient ?? null,
    },
    pressure6hAgo: hourIndex >= 6 ? data.weather[hourIndex - 6].pressure : null,
  };
}

export function compareSpots(data: SpotForecastData[], timeKey: string): SpotComparison[] {
  return data
    .flatMap((item) => {
      const built = buildForecastHour(item, timeKey);
      if (!built) return [];
      const selectedAt = new Date(timeKey);
      return [{
        spot: item.spot,
        hour: built.hour,
        score: calculateFishingScore(item.spot, built.hour, built.pressure6hAgo, {
          solunar: getSolunarData(selectedAt, item.spot.lat, item.spot.lon),
          selectedAt,
        }),
      }];
    })
    .sort((a, b) =>
      Number(Boolean(a.score.safetyWarning)) - Number(Boolean(b.score.safetyWarning)) ||
      b.score.total - a.score.total ||
      b.score.confidence - a.score.confidence ||
      a.spot.name.localeCompare(b.spot.name, 'es')
    );
}
