import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MeteoGaliciaResponse } from '../src/lib/tides-processor';
import type { TideData } from '../src/api/tides';
import handler from './tides';

const makeResponse = (date: string): MeteoGaliciaResponse => ({
  mareas: [
    {
      data: `${date}T00:00:00`,
      idPorto: 3,
      idPortoRef: 3,
      latitude: 42.233334,
      lonxitude: -8.716667,
      nomePorto: 'Vigo',
      listaMareas: [
        { altura: 0.4, data: `${date}T00:00:00`, hora: '03:00', idPorto: 3, idTipoMarea: 0, tipoMarea: 'Baixamar' },
        { altura: 2.6, data: `${date}T00:00:00`, hora: '09:00', idPorto: 3, idTipoMarea: 1, tipoMarea: 'Preamar' },
        { altura: 0.5, data: `${date}T00:00:00`, hora: '15:00', idPorto: 3, idTipoMarea: 0, tipoMarea: 'Baixamar' },
        { altura: 2.5, data: `${date}T00:00:00`, hora: '21:00', idPorto: 3, idTipoMarea: 1, tipoMarea: 'Preamar' },
      ],
    },
  ],
});

const makeRangeResponse = (): MeteoGaliciaResponse => ({
  mareas: ['2026-04-11', '2026-04-12', '2026-04-13'].flatMap(
    (date) => makeResponse(date).mareas
  ),
});

afterEach(() => vi.unstubAllGlobals());

describe('tides range endpoint', () => {
  it('uses one MeteoGalicia range request and returns one 72-hour result', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(makeRangeResponse()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));

    await handler(
      {
        method: 'GET',
        query: { lat: '42.23', lon: '-8.71', startDate: '2026-04-11', days: '3' },
      },
      { status, json, setHeader: vi.fn() }
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const sourceUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(sourceUrl.searchParams.get('dataIni')).toBe('11/04/2026');
    expect(sourceUrl.searchParams.get('dataFin')).toBe('13/04/2026');
    expect(status).toHaveBeenCalledWith(200);
    const result = json.mock.calls.at(-1)?.[0] as TideData;
    expect(result.hourly).toHaveLength(72);
    expect(result.hourly[24].time).toBe('2026-04-12T00:00');
    expect(result.hourly.at(-1)?.time).toBe('2026-04-13T23:00');
    expect(result.events).toHaveLength(12);
  });
});
