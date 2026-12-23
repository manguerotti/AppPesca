import { describe, expect, it } from 'vitest';
import { buildMeteoGaliciaTidesUrl } from './tides-processor';

describe('buildMeteoGaliciaTidesUrl', () => {
  it('requests the selected day using MeteoGalicia date format', () => {
    expect(buildMeteoGaliciaTidesUrl('2026-12-24')).toBe(
      'https://servizos.meteogalicia.gal/mgrss/predicion/mareas/jsonMareas.action?data=24%2F12%2F2026'
    );
  });
});
