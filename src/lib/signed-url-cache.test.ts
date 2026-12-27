import { beforeEach, describe, expect, it, vi } from 'vitest';
const createSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('./supabase', () => ({ supabase: { storage: { from: () => ({ createSignedUrl }) } } }));
import { getCachedSignedUrl, peekCachedSignedUrl } from './signed-url-cache';
describe('signed url cache', () => { beforeEach(() => { localStorage.clear(); createSignedUrl.mockReset(); createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://example.test/foto.jpg?token=1' }, error: null }); });
 it('reuses signed url without asking Supabase again', async () => { await expect(getCachedSignedUrl('catch-photos','a.jpg')).resolves.toContain('token=1'); await expect(getCachedSignedUrl('catch-photos','a.jpg')).resolves.toContain('token=1'); expect(createSignedUrl).toHaveBeenCalledTimes(1); expect(peekCachedSignedUrl('catch-photos','a.jpg')).toContain('token=1'); }); });
