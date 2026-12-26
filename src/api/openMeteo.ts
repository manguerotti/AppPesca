export interface WeatherHour {
  time: string; // ISO string (ej. "2026-12-22T10:00")
  temperature: number; // °C
  apparentTemperature?: number | null; // sensación térmica °C
  pressure: number; // hPa (msl)
  windSpeed: number; // km/h
  windGusts: number; // km/h
  windDirection: number; // grados (0-360, de dónde viene)
  precipitationProbability: number; // %
  cloudCover: number; // %
}

interface OpenMeteoWeatherResponse {
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature?: Array<number | null>;
    pressure_msl: number[];
    wind_speed_10m: number[];
    wind_gusts_10m: number[];
    wind_direction_10m: number[];
    precipitation_probability: number[];
    cloud_cover: number[];
  };
}

export async function fetchWeatherForecast(
  lat: number,
  lon: number,
  days = 3,
  signal?: AbortSignal
): Promise<WeatherHour[]> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'pressure_msl',
      'wind_speed_10m',
      'wind_gusts_10m',
      'wind_direction_10m',
      'precipitation_probability',
      'cloud_cover',
    ].join(','),
    wind_speed_unit: 'kmh',
    forecast_days: days.toString(),
    timezone: 'auto',
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetch(url, { signal });

  if (!res.ok) {
    throw new Error(`Open-Meteo Weather error: ${res.status} ${res.statusText}`);
  }

  const data: OpenMeteoWeatherResponse = await res.json();
  const { hourly } = data;

  return hourly.time.map((time, i) => ({
    time,
    temperature: hourly.temperature_2m[i],
    apparentTemperature: hourly.apparent_temperature?.[i] ?? null,
    pressure: hourly.pressure_msl[i],
    windSpeed: hourly.wind_speed_10m[i],
    windGusts: hourly.wind_gusts_10m[i],
    windDirection: hourly.wind_direction_10m[i],
    precipitationProbability: hourly.precipitation_probability[i] ?? 0,
    cloudCover: hourly.cloud_cover[i] ?? 0,
  }));
}