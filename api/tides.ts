/**
 * Proxy de mareas para AppPesca.
 *
 * Serverless Function de Vercel que consulta la API oficial gratuita de MeteoGalicia
 * (predicción de mareas por puerto) y devuelve los datos limpios en el formato
 * que espera el frontend (TideData), evitando problemas de CORS desde el navegador.
 *
 * Query params:
 *   - lat: latitud del spot
 *   - lon: longitud del spot
 *   - date: fecha opcional (YYYY-MM-DD). Por defecto hoy.
 *
 * Respuesta:
 *   { stationName, events: TideEvent[], hourly: TideSeriesPoint[], isFallback: false }
 */

// Coordenadas de los puertos de MeteoGalicia (idPorto -> nombre y coords)
// Fuente: https://abertos.xunta.gal/.../predicion-mareas (datos abiertos CC BY-SA 4.0)
const PORTS: Array<{ id: number; name: string; lat: number; lon: number }> = [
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

const METEOGALICIA_URL =
  'https://abertos.xunta.gal/catalogo/medio-abiente/-/dataset/0108/predicion-mareas/001/descarga-directa-ficheiro.json';

type MeteoGaliciaPort = {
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
};

type MeteoGaliciaResponse = { mareas: MeteoGaliciaPort[] };

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function findClosestPort(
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
function calculateCoefficient(amplitude: number): number {
  // Amplitud típica en Rías Baixas: ~1.0m (muertas) a ~4.0m (vivas)
  // Coeficiente: 20 (mínimo) a 120 (máximo)
  const coef = (amplitude - 0.5) / (4.0 - 0.5) * 100 + 20;
  return Math.max(20, Math.min(120, Math.round(coef)));
}

function parseTideTime(dateStr: string, timeStr: string): string {
  // dateStr: "2026-12-22T00:00:00", timeStr: "01:51"
  const [hh, mm] = timeStr.split(':').map(Number);
  const d = new Date(dateStr);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
}

module.exports = async function handler(
  req: { query: Record<string, string | string[]> },
  res: {
    status: (code: number) => { json: (body: unknown) => void };
    json: (body: unknown) => void;
    setHeader?: (name: string, value: string) => void;
  }
) {
  // CORS
  res.setHeader?.('Access-Control-Allow-Origin', '*');
  res.setHeader?.('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).json({ ok: true });
    return;
  }

  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);

    if (!lat || !lon) {
      res.status(400).json({ error: 'lat y lon son requeridos' });
      return;
    }

    // Consultar MeteoGalicia
    const response = await fetch(METEOGALICIA_URL, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 3600 }, // caché 1h en Vercel
    });

    if (!response.ok) {
      throw new Error(`MeteoGalicia error: ${response.status}`);
    }

    const data: MeteoGaliciaResponse = await response.json();
    const ports = data.mareas;

    // Encontrar puerto más cercano
    const port = findClosestPort(ports, lat, lon);
    if (!port) {
      res.status(404).json({ error: 'No se encontró puerto cercano' });
      return;
    }

    // Construir eventos de pleamar/bajamar
    const events = port.listaMareas.map((m) => {
      const type: 'high' | 'low' = m.idTipoMarea === 1 ? 'high' : 'low';
      return {
        time: parseTideTime(m.data, m.hora),
        type,
        height: m.altura,
      };
    });

    // Calcular coeficiente a partir de la amplitud del día
    const highs = events.filter((e) => e.type === 'high').map((e) => e.height);
    const lows = events.filter((e) => e.type === 'low').map((e) => e.height);
    const maxHigh = Math.max(...highs);
    const minLow = Math.min(...lows);
    const amplitude = maxHigh - minLow;
    const coefficient = calculateCoefficient(amplitude);

    // Añadir coeficiente a los eventos (mismo coeficiente para todo el día)
    events.forEach((e) => {
      (e as { coefficient?: number }).coefficient = coefficient;
    });

    // Generar serie horaria interpolada (48h desde ahora)
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    const hourly: Array<{ time: string; height: number; state: 'rising' | 'falling' | 'slack' }> = [];

    // Interpolación lineal simple entre eventos conocidos para generar puntos horarios
    const sortedEvents = [...events].sort((a, b) => a.time.localeCompare(b.time));

    for (let h = 0; h < 48; h++) {
      const tMs = startOfDay.getTime() + h * 3600 * 1000;
      const tIso = new Date(tMs).toISOString().slice(0, 16);

      // Encontrar el evento anterior y posterior más cercanos
      let prevEvent: { time: string; height: number } | null = null;
      let nextEvent: { time: string; height: number } | null = null;

      for (const e of sortedEvents) {
        const eMs = new Date(e.time).getTime();
        if (eMs <= tMs) prevEvent = { time: e.time, height: e.height };
        else if (!nextEvent) nextEvent = { time: e.time, height: e.height };
      }

      let height: number;
      let state: 'rising' | 'falling' | 'slack';

      if (prevEvent && nextEvent) {
        const prevMs = new Date(prevEvent.time).getTime();
        const nextMs = new Date(nextEvent.time).getTime();
        const ratio = (tMs - prevMs) / (nextMs - prevMs);
        height = prevEvent.height + (nextEvent.height - prevEvent.height) * ratio;
        // Determinar estado: si la siguiente altura es mayor, sube; si menor, baja
        state = nextEvent.height > prevEvent.height ? 'rising' : 'falling';
      } else if (prevEvent) {
        height = prevEvent.height;
        state = 'slack';
      } else {
        // Antes del primer evento: usar el primero
        height = sortedEvents[0]?.height ?? 2.1;
        state = 'slack';
      }

      hourly.push({
        time: tIso,
        height: Number(height.toFixed(2)),
        state,
      });
    }

    res.status(200).json({
      stationName: port.nomePorto,
      events: events.map((e) => ({
        time: e.time,
        type: e.type,
        height: e.height,
        coefficient: (e as { coefficient?: number }).coefficient,
      })),
      hourly,
      isFallback: false,
    });
  } catch (err) {
    console.error('Proxy mareas error:', err);
    res.status(500).json({ error: 'Error interno del proxy de mareas' });
  }
}
