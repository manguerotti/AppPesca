import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
  type?: string;
};
const handlerSource = readFileSync(resolve(process.cwd(), 'api/tides.ts'), 'utf8');

describe('Vercel tides function module format', () => {
  it('uses ESM consistently for the function and its shared processor', () => {
    expect(packageJson.type).toBe('module');
    expect(handlerSource).toMatch(/export default async function handler/);
    expect(handlerSource).toMatch(/from ['"]\.\.\/src\/lib\/tides-processor\.js['"]/);
    expect(handlerSource).not.toContain('module.exports');
  });
});
