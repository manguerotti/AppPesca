/**
 * Proxy de mareas para AppPesca.
 *
 * Serverless Function de Vercel que consulta la API oficial gratuita de MeteoGalicia
 * y devuelve los datos procesados para el spot y el día solicitado.
 */
import {
  buildMeteoGaliciaTidesRangeUrl,
  buildMeteoGaliciaTidesUrl,
  processTideData,
  processTideDataRange,
  type MeteoGaliciaResponse,
} from '../src/lib/tides-processor.js';

type QueryValue = string | string[] | undefined;

function firstQueryValue(value: QueryValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(
  req: {
    method?: string;
    query: Record<string, QueryValue>;
  },
  res: {
    status: (code: number) => { json: (body: unknown) => void };
    json: (body: unknown) => void;
    setHeader?: (name: string, value: string) => void;
  }
) {
  res.setHeader?.('Access-Control-Allow-Origin', '*');
  res.setHeader?.('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).json({ ok: true });
    return;
  }

  try {
    const lat = Number(firstQueryValue(req.query.lat));
    const lon = Number(firstQueryValue(req.query.lon));
    const startDate = firstQueryValue(req.query.startDate);
    const date = firstQueryValue(req.query.date) ?? new Date().toISOString().slice(0, 10);

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !req.query.lat || !req.query.lon) {
      res.status(400).json({ error: 'lat y lon son requeridos' });
      return;
    }

    if (startDate) {
      const days = Number(firstQueryValue(req.query.days) ?? '3');
      const startMs = Date.parse(`${startDate}T00:00:00Z`);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
        !Number.isFinite(startMs) ||
        new Date(startMs).toISOString().slice(0, 10) !== startDate ||
        days !== 3
      ) {
        res.status(400).json({ error: 'startDate válido y days=3 son requeridos' });
        return;
      }

      const endDate = new Date(startMs);
      endDate.setUTCDate(endDate.getUTCDate() + 2);
      const response = await fetch(
        buildMeteoGaliciaTidesRangeUrl(startDate, endDate.toISOString().slice(0, 10)),
        {
          headers: { Accept: 'application/json' },
          next: { revalidate: 3600 },
        }
      );
      if (!response.ok) throw new Error(`MeteoGalicia error: ${response.status}`);
      const data: MeteoGaliciaResponse = await response.json();
      res.status(200).json(processTideDataRange([data], lat, lon, startDate));
      return;
    }

    const response = await fetch(buildMeteoGaliciaTidesUrl(date), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error(`MeteoGalicia error: ${response.status}`);

    const data: MeteoGaliciaResponse = await response.json();
    const result = processTideData(data, lat, lon, date);
    res.status(200).json(result);
  } catch (err) {
    console.error('Proxy mareas error:', err);
    res.status(500).json({ error: 'Error interno del proxy de mareas' });
  }
};
