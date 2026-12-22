declare global {
  interface ImportMetaEnv {
    readonly VITE_TIDES_API_URL?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}

export type TideType = 'high' | 'low';

export interface TideEvent {
  time: string; // ISO string
  type: TideType;
  height: number; // metros sobre el cero hidrográfico
  coefficient?: number; // 20-120 (mareas muertas vs vivas)
}

export interface TideSeriesPoint {
  time: string;
  height: number;
  state: 'rising' | 'falling' | 'slack';
}

export interface TideData {
  stationName: string;
  events: TideEvent[];
  hourly: TideSeriesPoint[];
  isFallback: boolean;
}

import { processTideData } from '../lib/tides-processor';
import type { MeteoGaliciaResponse } from '../lib/tides-processor';

/**
 * Obtiene mareas para una ubicación.
 * Si VITE_TIDES_API_URL está definido (proxy de Vite/Vercel → MeteoGalicia),
 * usa datos reales. Si falla, usa el fallback astronómico como último recurso.
 */
export async function fetchTides(
  lat: number,
  lon: number,
  date: Date = new Date(),
  signal?: AbortSignal
): Promise<TideData> {
  const proxyUrl = import.meta.env.VITE_TIDES_API_URL;

  if (proxyUrl) {
    try {
      // MeteoGalicia espera fecha en formato YYYY-MM-DD, no ISO con hora
      const dateStr = date.toISOString().slice(0, 10);
      const res = await fetch(`${proxyUrl}?lat=${lat}&lon=${lon}&date=${dateStr}`, {
        signal,
      });
      if (res.ok) {
        const json = await res.json();
        // Si el proxy ya devolvió TideData procesado (tiene stationName e isFallback),
        // lo usamos directamente. Si es MeteoGaliciaResponse crudo, lo procesamos.
        if ((json as TideData).stationName && (json as TideData).isFallback !== undefined) {
          return json as TideData;
        }
        const remote = json as MeteoGaliciaResponse;
        return processTideData(remote, lat, lon);
      }
      console.warn(
        `MeteoGalicia proxy returned ${res.status} ${res.statusText}, usando fallback local`
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
      console.warn('Fallo al obtener mareas remotas, usando fallback local:', err);
    }
  } else {
    console.warn(
      'VITE_TIDES_API_URL no está definida. Usando fallback astronómico. ' +
      'Reinicia el servidor de desarrollo después de crear/editar .env'
    );
  }

  return generateFallbackTides(date);
}

/**
 * Fallback astronómico simplificado (solo como último recurso si el proxy falla).
 * Periodo lunar aproximado: 12.42 horas (44712 segundos).
 */
function generateFallbackTides(startDate: Date): TideData {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);

  const LUNAR_CYCLE_MS = 12.42 * 60 * 60 * 1000;
  const MEAN_LEVEL = 2.1; // metros (típico Atlántico / Rías Baixas)
  const AMPLITUDE = 1.45; // metros
  const PHASE_OFFSET_MS = 3.2 * 60 * 60 * 1000; // desfase arbitrario

  const heightAt = (tMs: number) =>
    Number((MEAN_LEVEL + AMPLITUDE * Math.sin((2 * Math.PI * (tMs + PHASE_OFFSET_MS)) / LUNAR_CYCLE_MS)).toFixed(2));

  // Serie horaria para 48h
  const hourly: TideSeriesPoint[] = [];
  for (let h = 0; h < 48; h++) {
    const tMs = start.getTime() + h * 3600 * 1000;
    const prev = heightAt(tMs - 15 * 60 * 1000);
    const curr = heightAt(tMs);
    const next = heightAt(tMs + 15 * 60 * 1000);

    let state: TideSeriesPoint['state'] = 'rising';
    if (Math.abs(next - prev) < 0.05) state = 'slack';
    else if (next < prev) state = 'falling';

    hourly.push({
      time: new Date(tMs).toISOString().slice(0, 16),
      height: curr,
      state,
    });
  }

  // Detectar pleamares y bajamares (extremos locales) en esas 48h
  const events: TideEvent[] = [];
  const stepMs = 10 * 60 * 1000;
  let prevH = heightAt(start.getTime() - stepMs);
  let currH = heightAt(start.getTime());

  for (let t = start.getTime() + stepMs; t < start.getTime() + 48 * 3600 * 1000; t += stepMs) {
    const nextH = heightAt(t);
    if (currH > prevH && currH >= nextH) {
      events.push({
        time: new Date(t - stepMs).toISOString().slice(0, 16),
        type: 'high',
        height: currH,
        coefficient: 78,
      });
    } else if (currH < prevH && currH <= nextH) {
      events.push({
        time: new Date(t - stepMs).toISOString().slice(0, 16),
        type: 'low',
        height: currH,
        coefficient: 78,
      });
    }
    prevH = currH;
    currH = nextH;
  }

  return {
    stationName: 'Fallback astronómico (Rías Baixas)',
    events,
    hourly,
    isFallback: true,
  };
}
