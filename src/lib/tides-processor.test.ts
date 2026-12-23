import { describe, expect, it } from 'vitest';
import type { MeteoGaliciaResponse } from './tides-processor';
import { processTideData } from './tides-processor';

const raw: MeteoGaliciaResponse = {
  mareas: [
    {
      data: '2026-04-10T00:00:00',
      idPorto: 3,
      idPortoRef: 3,
      latitude: 42.233334,
      lonxitude: -8.716667,
      nomePorto: 'Vigo',
      listaMareas: [
        {
          altura: 0.5,
          data: '2026-04-10T00:00:00',
          hora: '02:00',
          idPorto: 3,
          idTipoMarea: 0,
          tipoMarea: 'Baixamar',
        },
        {
          altura: 2.5,
          data: '2026-04-10T00:00:00',
          hora: '08:00',
          idPorto: 3,
          idTipoMarea: 1,
          tipoMarea: 'Preamar',
        },
        {
          altura: 0.6,
          data: '2026-04-10T00:00:00',
          hora: '14:00',
          idPorto: 3,
          idTipoMarea: 0,
          tipoMarea: 'Baixamar',
        },
        {
          altura: 2.4,
          data: '2026-04-10T00:00:00',
          hora: '20:00',
          idPorto: 3,
          idTipoMarea: 1,
          tipoMarea: 'Preamar',
        },
        {
          altura: 0.4,
          data: '2026-04-11T00:00:00',
          hora: '03:00',
          idPorto: 3,
          idTipoMarea: 0,
          tipoMarea: 'Baixamar',
        },
        {
          altura: 2.6,
          data: '2026-04-11T00:00:00',
          hora: '09:00',
          idPorto: 3,
          idTipoMarea: 1,
          tipoMarea: 'Preamar',
        },
      ],
    },
  ],
};

describe('processTideData', () => {
  it('builds the tide series and events for the requested forecast date', () => {
    const result = processTideData(raw, 42.23, -8.71, '2026-04-11');

    expect(result.hourly).toHaveLength(24);
    expect(result.hourly[0].time).toBe('2026-04-11T00:00');
    expect(result.hourly.at(-1)?.time).toBe('2026-04-11T23:00');
    expect(result.events.map(({ time }) => time)).toEqual([
      '2026-04-11T03:00',
      '2026-04-11T09:00',
    ]);
  });

  it('returns no tide data for a date absent from the source response', () => {
    const result = processTideData(raw, 42.23, -8.71, '2026-04-12');

    expect(result.hourly).toEqual([]);
    expect(result.events).toEqual([]);
  });
});
