import { describe, expect, it } from 'vitest';
import { speciesShape } from './PersonalAquarium';
describe('speciesShape', () => {
  it('reconoce cefalópodos y congrio', () => {
    expect(speciesShape('Calamar')).toBe('squid');
    expect(speciesShape('Choco')).toBe('cuttlefish');
    expect(speciesShape('Pulpo')).toBe('octopus');
    expect(speciesShape('Congrio')).toBe('eel');
    expect(speciesShape('Lubina')).toBe('fish');
  });
});
