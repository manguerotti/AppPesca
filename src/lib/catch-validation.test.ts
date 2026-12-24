import { describe, expect, it } from 'vitest';
import { isUuid } from './catch-validation';

describe('validación de captura', () => {
  it('rechaza un ID textual de spot como samil', () => {
    expect(isUuid('samil')).toBe(false);
  });

  it('acepta un UUID válido de spot', () => {
    expect(isUuid('7b6a9f2d-5e14-4c0d-a3e8-2b12dcf6b91a')).toBe(true);
  });
});
