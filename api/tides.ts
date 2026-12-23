/**
 * Proxy de mareas para AppPesca.
 *
 * Serverless Function de Vercel que consulta la API oficial gratuita de MeteoGalicia
 * y devuelve los datos procesados para el spot y el día solicitado.
 */
import {
  buildMeteoGaliciaTidesUrl,
  processTideData,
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
    const date = firstQueryValue(req.query.date) ?? new Date().toISOString().slice(0, 10);

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !req.query.lat || !req.query.lon) {
      res.status(400).json({ error: 'lat y lon son requeridos' });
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
