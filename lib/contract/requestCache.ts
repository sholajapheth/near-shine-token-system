'use client';

// Simple in-memory cache for RPC requests to prevent duplicate calls
interface CacheEntry {
  data: any;
  timestamp: number;
  promise?: Promise<any>;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 60000; // 60 seconds cache - longer to reduce RPC calls

export function getCachedRequest(key: string): any | null {
  const entry = cache.get(key);
  if (!entry) return null;

  const age = Date.now() - entry.timestamp;
  if (age > CACHE_TTL) {
    cache.delete(key);
    return null;
  }

  return entry.data;
}

export function setCachedRequest(key: string, data: any): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
  });
}

export function getOrCreateRequest<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = getCachedRequest(key);
  if (cached !== null) {
    return Promise.resolve(cached);
  }

  const entry = cache.get(key);
  if (entry?.promise) {
    return entry.promise;
  }

  const promise = fetcher().then((result) => {
    setCachedRequest(key, result);
    const entry = cache.get(key);
    if (entry) {
      entry.promise = undefined;
    }
    return result;
  });

  cache.set(key, {
    data: null,
    timestamp: Date.now(),
    promise,
  });

  return promise;
}

export function clearCache(): void {
  cache.clear();
}
