import NodeCache from "node-cache";

export type CacheStatus = "HIT" | "MISS";

export const appCache = new NodeCache({
    stdTTL: 60,
    checkperiod: 120,
    useClones: true,
});

export function getCache<T>(key: string): T | undefined {
    return appCache.get<T>(key);
}

export function setCache<T>(key: string, value: T, ttlSeconds?: number): boolean {
    if (ttlSeconds !== undefined) {
        return appCache.set(key, value, ttlSeconds);
    }
    return appCache.set(key, value);
}

export function invalidateCacheByPrefix(prefix: string): number {
    const keys = appCache.keys().filter((k) => k.startsWith(prefix));
    if (keys.length === 0) {
        return 0;
    }
    return appCache.del(keys);
}

export function clearCache(): void {
    appCache.flushAll();
}
