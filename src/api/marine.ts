export interface MarineHour {
  time: string;
  waveHeight: number | null; // metros
  waveDirection: number | null; // grados (0-360)
  wavePeriod: number | null; // segundos
  swellHeight: number | null; // metros (mar de fondo)
  swellPeriod: number | null; // segundos
  seaSurfaceTemp: number | null; // °C (si el modelo lo cubre)
}

interface OpenMeteoMarineResponse {
  hourly: {
    time: string[];
    wave_height: (number | null)[];
    wave_direction: (number | null)[];
    wave_period: (number | null)[];
    swell_wave_height: (number | null)[];
    swell_wave_period: (number | null)[];
    sea_surface_temperature?: (number | null)[];
  };
}

export async function fetchMarineForecast(
  lat: number,
  lon: number,
  days = 3,
  signal?: AbortSignal
): Promise<MarineHour[]> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    hourly: [
      'wave_height',
      'wave_direction',
      'wave_period',
      'swell_wave_height',
      'swell_wave_period',
      'sea_surface_temperature',
    ].join(','),
    forecast_days: days.toString(),
    timezone: 'auto',
  });

  const url = `https://marine-api.open-meteo.com/v1/marine?${params.toString()}`;
  const res = await fetch(url, { signal });

  if (!res.ok) {
    throw new Error(`Open-Meteo Marine error: ${res.status} ${res.statusText}`);
  }

  const data: OpenMeteoMarineResponse = await res.json();
  const { hourly } = data;

  return hourly.time.map((time, i) => ({
    time,
    waveHeight: hourly.wave_height[i] ?? null,
    waveDirection: hourly.wave_direction[i] ?? null,
    wavePeriod: hourly.wave_period[i] ?? null,
    swellHeight: hourly.swell_wave_height[i] ?? null,
    swellPeriod: hourly.swell_wave_period[i] ?? null,
    seaSurfaceTemp: hourly.sea_surface_temperature?.[i] ?? null,
  }));
}