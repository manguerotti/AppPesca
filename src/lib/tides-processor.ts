/**
 * Procesador compartido de datos de marea de MeteoGalicia.
 *
 * Se usa tanto en el frontend (cuando consulta el proxy de Vite/Vercel)
 * como en el Serverless Function de Vercel (api/tides.ts).
 *
 * La API de MeteoGalicia devuelve TODOS los puertos en una sola respuesta.
 * Este módulo filtra el puerto más cercano a las coordenadas del spot,
 * calcula el coeficiente y genera la serie horaria interpolada.
 */

import type { TideData, TideEvent, TideSeriesPoint } from '../api/tides';

export interface MeteoGaliciaPort {
  data: string;
  idPorto: number;
  idPortoRef: number;
  latitude: number;
  lonxitude: number;
  nomePorto: string;
  listaMareas: Array<{
    altura: number;
    data: string;
    hora: string;
    idPorto: number;
    idTipoMarea: number; // 1 = Preamar (pleamar), 0 = Baixamar (bajamar)
    tipoMarea: 'Preamar' | 'Baixamar';
  }>;
}

export interface MeteoGaliciaResponse {
  mareas: MeteoGaliciaPort[];
}

/** Coordenadas de los puertos de MeteoGalicia (idPorto -> nombre y coords) */
export const PORTS: Array<{ id: number; name: string; lat: number; lon: number }> = [
  { id: 1, name: 'A Coruña', lat: 43.35, lon: -8.383333 },
  { id: 3, name: 'Vigo', lat: 42.233334, lon: -8.716667 },
  { id: 4, name: 'Vilagarcía', lat: 42.583332, lon: -8.766667 },
  { id: 6, name: 'Ría de Foz', lat: 43.566666, lon: -7.233333 },
  { id: 7, name: 'Corcubión', lat: 42.95, lon: -9.2 },
  { id: 8, name: 'Ría de Camariñas', lat: 43.13333, lon: -9.183333 },
  { id: 9, name: 'Ría de Corme', lat: 43.233334, lon: -9.0 },
  { id: 10, name: 'A Guarda', lat: 41.9, lon: -8.883333 },
  { id: 11, name: 'Ribeira', lat: 42.55, lon: -8.983333 },
  { id: 12, name: 'Muros', lat: 42.766666, lon: -9.05 },
  { id: 13, name: 'Pontevedra', lat: 42.433334, lon: -8.65 },
  { id: 14, name: 'Ferrol Porto Exterior', lat: 43.462776, lon: -8.325556 },
  { id: 15, name: 'Marín', lat: 42.406113, lon: -8.691111 },
  { id: 16, name: 'Ferrol', lat: 43.476112, lon: -8.248333 },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findClosestPort(
  ports: MeteoGaliciaPort[],
  lat: number,
  lon: number
): MeteoGaliciaPort | null {
  if (ports.length === 0) return null;
  return ports.reduce((best, p) => {
    const d = haversineKm(lat, lon, p.latitude, p.lonxitude);
    if (!best || d < best.dist) return { port: p, dist: d };
    return best;
  }, { port: null as MeteoGaliciaPort | null, dist: Infinity as number }).port;
}

/**
 * Calcula coeficiente de marea (20-120) a partir de la amplitud (pleamar - bajamar).
 * Aproximación basada en rangos típicos del Atlántico gallego.
 */
export function calculateCoefficient(amplitude: number): number {
  const coef = (amplitude - 0.5) / (4.0 - 0.5) * 100 + 20;
  return Math.max(20, Math.min(120, Math.round(coef)));
}

export function parseTideTime(dateStr: string, timeStr: string): string {
  const [hh, mm] = timeStr.split(':').map(Number);
  const d = new Date(dateStr);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
}

/**
 * Procesa la respuesta cruda de MeteoGalicia y devuelve TideData
 * para el puerto más cercano a las coordenadas dadas.
 */
export function processTideData(
  raw: MeteoGaliciaResponse,
  lat: number,
  lon: number
): TideData {
  const ports = raw.mareas;
  const port = findClosestPort(ports, lat, lon);
  if (!port) {
    throw new Error('No se encontró puerto cercano');
  }

  // Eventos de pleamar/bajamar
  const events: TideEvent[] = port.listaMareas.map((m) => {
    const type: 'high' | 'low' = m.idTipoMarea === 1 ? 'high' : 'low';
    return {
      time: parseTideTime(m.data, m.hora),
      type,
      height: m.altura,
    };
  });

  // Coeficiente a partir de la amplitud del día
  const highs = events.filter((e) => e.type === 'high').map((e) => e.height);
  const lows = events.filter((e) => e.type === 'low').map((e) => e.height);
  const maxHigh = Math.max(...highs);
  const minLow = Math.min(...lows);
  const amplitude = maxHigh - minLow;
  const coefficient = calculateCoefficient(amplitude);

  events.forEach((e) => {
    (e as { coefficient?: number }).coefficient = coefficient;
  });

  // Serie horaria interpolada (48h desde hoy a las 00:00)
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const sortedEvents = [...events].sort((a, b) => a.time.localeCompare(b.time));

  const hourly: TideSeriesPoint[] = [];
  for (let h = 0; h < 48; h++) {
    const tMs = startOfDay.getTime() + h * 3600 * 1000;
    const tIso = new Date(tMs).toISOString().slice(0, 16);

    let prevEvent: { time: string; height: number } | null = null;
    let nextEvent: { time: string; height: number } | null = null;

    for (const e of sortedEvents) {
      const eMs = new Date(e.time).getTime();
      if (eMs <= tMs) prevEvent = { time: e.time, height: e.height };
      else if (!nextEvent) nextEvent = { time: e.time, height: e.height };
    }

    let height: number;
    let state: TideSeriesPoint['state'];

    if (prevEvent && nextEvent) {
      const prevMs = new Date(prevEvent.time).getTime();
      const nextMs = new Date(nextEvent.time).getTime();
      const ratio = (tMs - prevMs) / (nextMs - prevMs);
      height = prevEvent.height + (nextEvent.height - prevEvent.height) * ratio;
      state = nextEvent.height > prevEvent.height ? 'rising' : 'falling';
    } else if (prevEvent) {
      height = prevEvent.height;
      state = 'slack';
    } else {
      height = sortedEvents[0]?.height ?? 2.1;
      state = 'slack';
    }

    hourly.push({
      time: tIso,
      height: Number(height.toFixed(2)),
      state,
    });
  }

  return {
    stationName: port.nomePorto,
    events: events.map((e) => ({
      time: e.time,
      type: e.type,
      height: e.height,
      coefficient: (e as { coefficient?: number }).coefficient,
    })),
    hourly,
    isFallback: false,
  };
}
