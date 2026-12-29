import Redis from "ioredis";
import { getEnv } from "../env";

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();
let redisClient: Redis | null = null;
let redisDisabled = false;

function getRedisClient(): Redis | null {
  if (redisDisabled) return null;
  const { REDIS_URL } = getEnv();
  if (!REDIS_URL) return null;
  if (redisClient) return redisClient;

  try {
    redisClient = new Redis(REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableReadyCheck: false,
      connectTimeout: 2500,
    });
    redisClient.on("error", () => {
      // Fail open to memory cache if Redis becomes unreachable
    });
    return redisClient;
  } catch {
    redisDisabled = true;
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (client) {
    try {
      const raw = await client.get(key);
      if (raw !== null) return JSON.parse(raw) as T;
    } catch {
      // Fall through to memory cache
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  return JSON.parse(entry.value) as T;
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds = 60): Promise<void> {
  const serialized = JSON.stringify(value);
  const client = getRedisClient();
  if (client) {
    try {
      await client.set(key, serialized, "EX", ttlSeconds);
    } catch {
      // Fall through to memory cache
    }
  }

  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDelete(key: string): Promise<void> {
  memoryCache.delete(key);
  const client = getRedisClient();
  if (client) {
    try {
      await client.del(key);
    } catch {
      // Ignore
    }
  }
}

export async function getOrSetCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<{ value: T; cacheHit: boolean; backend: "redis" | "memory" }> {
  const cached = await cacheGet<T>(key);
  if (cached !== null) {
    return {
      value: cached,
      cacheHit: true,
      backend: getRedisClient() ? "redis" : "memory",
    };
  }
  const value = await fetcher();
  await cacheSet(key, value, ttlSeconds);
  return {
    value,
    cacheHit: false,
    backend: getRedisClient() ? "redis" : "memory",
  };
}
