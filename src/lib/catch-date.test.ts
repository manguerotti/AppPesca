import { describe, expect, it } from 'vitest';
import { getLocalDateKey, isCatchDateValid } from './catch-date';

describe('fecha de captura', () => {
  it('usa la fecha local de hoy', () => {
    const today = new Date(2026, 11, 24, 23, 30);

    expect(getLocalDateKey(today)).toBe('2026-12-24');
  });

  it('permite una fecha pasada', () => {
    expect(isCatchDateValid('2026-12-23', '2026-12-24')).toBe(true);
  });

  it('rechaza una fecha futura', () => {
    expect(isCatchDateValid('2026-12-25', '2026-12-24')).toBe(false);
  });
});
