import { describe, expect, it } from 'vitest';
import type { MeteoGaliciaResponse } from './tides-processor';
import {
  buildMeteoGaliciaTidesRangeUrl,
  calculateCoefficient,
  findClosestPort,
  parseTideTime,
  processTideData,
  processTideDataRange,
} from './tides-processor';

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

  it('builds one continuous 72-hour series and keeps events across date boundaries', () => {
    const makeEvent = (
      date: string,
      hour: string,
      height: number,
      idTipoMarea: 0 | 1
    ): MeteoGaliciaResponse['mareas'][number]['listaMareas'][number] => ({
      altura: height,
      data: `${date}T00:00:00`,
      hora: `${hour}:00`,
      idPorto: 3,
      idTipoMarea,
      tipoMarea: idTipoMarea === 1 ? 'Preamar' : 'Baixamar',
    });
    const rawRange: MeteoGaliciaResponse = {
      mareas: [
        {
          ...raw.mareas[0],
          data: '2026-04-11T00:00:00',
          listaMareas: [
            makeEvent('2026-04-11', '03', 0.4, 0),
            makeEvent('2026-04-11', '09', 2.6, 1),
            makeEvent('2026-04-11', '15', 0.5, 0),
            makeEvent('2026-04-11', '21', 2.5, 1),
          ],
        },
        {
          ...raw.mareas[0],
          data: '2026-04-12T00:00:00',
          listaMareas: [
            makeEvent('2026-04-12', '03', 0.3, 0),
            makeEvent('2026-04-12', '09', 2.7, 1),
            makeEvent('2026-04-12', '15', 0.4, 0),
            makeEvent('2026-04-12', '21', 2.6, 1),
          ],
        },
        {
          ...raw.mareas[0],
          data: '2026-04-13T00:00:00',
          listaMareas: [
            makeEvent('2026-04-13', '03', 0.2, 0),
            makeEvent('2026-04-13', '09', 2.8, 1),
            makeEvent('2026-04-13', '15', 0.3, 0),
            makeEvent('2026-04-13', '21', 2.7, 1),
          ],
        },
      ],
    };

    const result = processTideDataRange([rawRange], 42.23, -8.71, '2026-04-11');

    expect(result.hourly).toHaveLength(72);
    expect(result.hourly[0].time).toBe('2026-04-11T00:00');
    expect(result.hourly[24]).toEqual({
      time: '2026-04-12T00:00',
      height: 1.4,
      state: 'falling',
    });
    expect(result.hourly.at(-1)?.time).toBe('2026-04-13T23:00');
    expect(result.events[0].time).toBe('2026-04-11T03:00');
    expect(result.events.at(-1)?.time).toBe('2026-04-13T21:00');
  });

  it('returns no tide data for a date absent from the source response', () => {
    const result = processTideData(raw, 42.23, -8.71, '2026-04-12');

    expect(result.hourly).toEqual([]);
    expect(result.events).toEqual([]);
  });
});

describe('tide processor helpers', () => {
  it('finds the closest port and returns null for an empty port list', () => {
    const farther = {
      ...raw.mareas[0],
      idPorto: 1,
      latitude: 43.35,
      lonxitude: -8.383333,
      nomePorto: 'A Coruña',
    };

    expect(findClosestPort([farther, raw.mareas[0]], 42.23, -8.71)?.nomePorto).toBe('Vigo');
    expect(findClosestPort([], 42.23, -8.71)).toBeNull();
  });

  it.each([
    [0, 20],
    [0.5, 20],
    [2.25, 70],
    [4, 120],
    [5, 120],
  ])('maps a tide amplitude of %s m to coefficient %s', (amplitude, coefficient) => {
    expect(calculateCoefficient(amplitude)).toBe(coefficient);
  });

  it('parses MeteoGalicia date and time fields into a wall-clock timestamp', () => {
    expect(parseTideTime('2026-04-11T00:00:00', '09:30:00')).toBe('2026-04-11T09:30');
  });

  it('throws when the source response contains no ports', () => {
    expect(() => processTideData({ mareas: [] }, 42.23, -8.71, '2026-04-11')).toThrow(
      'No se encontró puerto cercano'
    );
  });

  it('interpolates heights and states between tide events', () => {
    const result = processTideData(raw, 42.23, -8.71, '2026-04-10');

    expect(result.hourly[5]).toEqual({ time: '2026-04-10T05:00', height: 1.5, state: 'rising' });
    expect(result.hourly[11]).toEqual({ time: '2026-04-10T11:00', height: 1.55, state: 'falling' });
    expect(result.events.every(({ coefficient }) => coefficient === 63)).toBe(true);
  });
});

describe('MeteoGalicia range URL', () => {
  it('encodes the inclusive start and end dates in one source request', () => {
    expect(buildMeteoGaliciaTidesRangeUrl('2026-04-11', '2026-04-13')).toBe(
      'https://servizos.meteogalicia.gal/mgrss/predicion/mareas/jsonMareas.action?dataIni=11%2F04%2F2026&dataFin=13%2F04%2F2026'
    );
  });
});
