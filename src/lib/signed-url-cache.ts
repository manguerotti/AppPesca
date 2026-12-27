import { supabase } from './supabase';
const KEY = 'apppesca-signed-urls-v1';
const TTL_SECONDS = 24 * 60 * 60;
type Cache = Record<string, { url: string; expiresAt: number }>;
function readCache(): Cache { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Cache; } catch { return {}; } }
function writeCache(cache: Cache) { const entries = Object.entries(cache).filter(([, v]) => v.expiresAt > Date.now()).slice(-100); try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries))); } catch { /* sin caché */ } }
export function peekCachedSignedUrl(bucket: string, path: string): string | undefined { const hit = readCache()[`${bucket}:${path}`]; return hit && hit.expiresAt > Date.now() + 60_000 ? hit.url : undefined; }
export async function getCachedSignedUrl(bucket: string, path: string): Promise<string | undefined> {
  const cached = peekCachedSignedUrl(bucket, path); if (cached) return cached;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, TTL_SECONDS);
  if (error || !data?.signedUrl) return undefined;
  const cache = readCache(); cache[`${bucket}:${path}`] = { url: data.signedUrl, expiresAt: Date.now() + (TTL_SECONDS - 300) * 1000 }; writeCache(cache);
  return data.signedUrl;
}
