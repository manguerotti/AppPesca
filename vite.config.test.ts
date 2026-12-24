import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Plugin, ViteDevServer } from 'vite';
import type { MeteoGaliciaResponse } from './src/lib/tides-processor';
import { tidesProxyPlugin } from './vite.config';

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

describe('Vite tides proxy', () => {
  it('serves one three-day range response from the local API route', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(makeRangeResponse()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const use = vi.fn();
    const plugin = tidesProxyPlugin() as Plugin;
    plugin.configureServer?.({ middlewares: { use } } as unknown as ViteDevServer);
    const middleware = use.mock.calls[0]?.[1] as (
      req: { url: string },
      res: { statusCode: number; setHeader: ReturnType<typeof vi.fn>; end: ReturnType<typeof vi.fn> },
      next: () => void
    ) => Promise<void>;
    const res = {
      statusCode: 0,
      setHeader: vi.fn(),
      end: vi.fn(),
    };

    await middleware(
      { url: '?lat=42.23&lon=-8.71&startDate=2026-04-11&days=3' },
      res,
      vi.fn()
    );

    expect(res.statusCode).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const sourceUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(sourceUrl.searchParams.get('dataIni')).toBe('11/04/2026');
    expect(sourceUrl.searchParams.get('dataFin')).toBe('13/04/2026');
    const result = JSON.parse(res.end.mock.calls[0][0]) as { hourly: Array<{ time: string }> };
    expect(result.hourly).toHaveLength(72);
    expect(result.hourly.at(-1)?.time).toBe('2026-04-13T23:00');
  });
});
