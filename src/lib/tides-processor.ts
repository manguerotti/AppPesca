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

const METEOGALICIA_TIDES_ENDPOINT =
  'https://servizos.meteogalicia.gal/mgrss/predicion/mareas/jsonMareas.action';

export function buildMeteoGaliciaTidesUrl(dateKey: string): string {
  const [year, month, day] = dateKey.split('-');
  const params = new URLSearchParams({ data: `${day}/${month}/${year}` });
  return `${METEOGALICIA_TIDES_ENDPOINT}?${params.toString()}`;
}

export function buildMeteoGaliciaTidesRangeUrl(startDateKey: string, endDateKey: string): string {
  const formatDate = (dateKey: string) => {
    const [year, month, day] = dateKey.split('-');
    return `${day}/${month}/${year}`;
  };
  const params = new URLSearchParams({
    dataIni: formatDate(startDateKey),
    dataFin: formatDate(endDateKey),
  });
  return `${METEOGALICIA_TIDES_ENDPOINT}?${params.toString()}`;
}

export function parseTideTime(dateStr: string, timeStr: string): string {
  return `${dateStr.slice(0, 10)}T${timeStr.slice(0, 5)}`;
}

function wallClockToMs(time: string): number {
  const [datePart, timePart] = time.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  return Date.UTC(year, month - 1, day, hour, minute);
}

function buildHourlySeries(
  sortedEvents: TideEvent[],
  startDateKey: string,
  hourCount: number
): TideSeriesPoint[] {
  const startMs = wallClockToMs(`${startDateKey}T00:00`);
  const hourly: TideSeriesPoint[] = [];

  for (let hour = 0; hour < hourCount; hour++) {
    const timeMs = startMs + hour * 3600 * 1000;
    const time = new Date(timeMs).toISOString().slice(0, 16);
    let prevEvent: TideEvent | null = null;
    let nextEvent: TideEvent | null = null;

    for (const event of sortedEvents) {
      if (wallClockToMs(event.time) <= timeMs) prevEvent = event;
      else if (!nextEvent) nextEvent = event;
    }

    let height: number;
    let state: TideSeriesPoint['state'];
    if (prevEvent && nextEvent) {
      const prevMs = wallClockToMs(prevEvent.time);
      const nextMs = wallClockToMs(nextEvent.time);
      const ratio = (timeMs - prevMs) / (nextMs - prevMs);
      height = prevEvent.height + (nextEvent.height - prevEvent.height) * ratio;
      state = nextEvent.height > prevEvent.height ? 'rising' : 'falling';
    } else if (prevEvent) {
      height = prevEvent.height;
      state = 'slack';
    } else if (nextEvent) {
      height = nextEvent.height;
      state = 'slack';
    } else {
      height = 2.1;
      state = 'slack';
    }

    hourly.push({ time, height: Number(height.toFixed(2)), state });
  }

  return hourly;
}

/**
 * Procesa la respuesta cruda de MeteoGalicia y devuelve TideData
 * para el puerto más cercano y la fecha solicitada.
 */
export function processTideData(
  raw: MeteoGaliciaResponse,
  lat: number,
  lon: number,
  dateKey = new Date().toISOString().slice(0, 10)
): TideData {
  const port = findClosestPort(raw.mareas, lat, lon);
  if (!port) {
    throw new Error('No se encontró puerto cercano');
  }

  const allEvents: TideEvent[] = port.listaMareas.map((m) => ({
    time: parseTideTime(m.data, m.hora),
    type: m.idTipoMarea === 1 ? 'high' : 'low',
    height: m.altura,
  }));
  const events = allEvents.filter((event) => event.time.slice(0, 10) === dateKey);

  if (events.length === 0) {
    return { stationName: port.nomePorto, events: [], hourly: [], isFallback: false };
  }

  const highs = events.filter((event) => event.type === 'high').map((event) => event.height);
  const lows = events.filter((event) => event.type === 'low').map((event) => event.height);
  const coefficient =
    highs.length > 0 && lows.length > 0
      ? calculateCoefficient(Math.max(...highs) - Math.min(...lows))
      : undefined;
  const selectedEvents = events.map((event) => ({ ...event, coefficient }));
  const sortedEvents = [...allEvents].sort((a, b) => a.time.localeCompare(b.time));
  const hourly = buildHourlySeries(sortedEvents, dateKey, 24);

  return {
    stationName: port.nomePorto,
    events: selectedEvents,
    hourly,
    isFallback: false,
  };
}

export function processTideDataRange(
  responses: readonly MeteoGaliciaResponse[],
  lat: number,
  lon: number,
  startDateKey: string,
  dayCount = 3
): TideData {
  const sourcePorts = responses.flatMap((response) => response.mareas);
  const closestPort = findClosestPort(sourcePorts, lat, lon);
  if (!closestPort) throw new Error('No se encontró puerto cercano');

  const ports = sourcePorts.filter((port) => port.idPorto === closestPort.idPorto);
  const allEventsByTime = new Map<string, TideEvent>();
  for (const port of ports) {
    for (const tide of port.listaMareas) {
      const event: TideEvent = {
        time: parseTideTime(tide.data, tide.hora),
        type: tide.idTipoMarea === 1 ? 'high' : 'low',
        height: tide.altura,
      };
      if (!allEventsByTime.has(event.time)) allEventsByTime.set(event.time, event);
    }
  }

  const startMs = wallClockToMs(`${startDateKey}T00:00`);
  const endMs = startMs + dayCount * 24 * 3600 * 1000;
  const rangeEvents = [...allEventsByTime.values()]
    .filter((event) => {
      const eventMs = wallClockToMs(event.time);
      return eventMs >= startMs && eventMs < endMs;
    })
    .sort((a, b) => a.time.localeCompare(b.time));

  if (rangeEvents.length === 0) {
    return { stationName: closestPort.nomePorto, events: [], hourly: [], isFallback: false };
  }

  const coefficientByDate = new Map<string, number | undefined>();
  for (const event of rangeEvents) {
    const dateKey = event.time.slice(0, 10);
    if (coefficientByDate.has(dateKey)) continue;
    const dayEvents = rangeEvents.filter((candidate) => candidate.time.slice(0, 10) === dateKey);
    const highs = dayEvents.filter(({ type }) => type === 'high').map(({ height }) => height);
    const lows = dayEvents.filter(({ type }) => type === 'low').map(({ height }) => height);
    coefficientByDate.set(
      dateKey,
      highs.length > 0 && lows.length > 0
        ? calculateCoefficient(Math.max(...highs) - Math.min(...lows))
        : undefined
    );
  }

  const events = rangeEvents.map((event) => ({
    ...event,
    coefficient: coefficientByDate.get(event.time.slice(0, 10)),
  }));
  const sortedEvents = [...allEventsByTime.values()].sort((a, b) => a.time.localeCompare(b.time));

  return {
    stationName: closestPort.nomePorto,
    events,
    hourly: buildHourlySeries(sortedEvents, startDateKey, dayCount * 24),
    isFallback: false,
  };
}
