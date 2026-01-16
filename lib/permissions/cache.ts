import type { CacheEntry, CacheStats } from './types';

class PermissionCache {
  private cache: Map<string, CacheEntry<any>>;
  private stats: CacheStats;
  private defaultTTL: number;

  constructor(defaultTTL: number = 5 * 60 * 1000) {
    this.cache = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      size: 0,
      entries: 0,
    };
    this.defaultTTL = defaultTTL;
  }

  private sanitizeKeyPart(part: string): string {
    return part.replace(/[^a-zA-Z0-9_-]/g, '').substring(0, 100);
  }

  generateKey(
    prefix: string,
    userId: string,
    moduleCode?: string,
    ...params: string[]
  ): string {
    const parts = [this.sanitizeKeyPart(prefix), this.sanitizeKeyPart(userId)];
    if (moduleCode) parts.push(this.sanitizeKeyPart(moduleCode));
    parts.push(...params.map(p => this.sanitizeKeyPart(p)));
    return parts.join(':');
  }

  set<T>(key: string, data: T, ttl?: number, tags: string[] = []): void {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL,
      tags,
    };

    this.cache.set(key, entry);
    this.stats.size = this.calculateSize();
    this.stats.entries = this.cache.size;
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    const age = Date.now() - entry.timestamp;
    if (age > entry.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.entries = this.cache.size;
      return null;
    }

    this.stats.hits++;
    return entry.data as T;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  delete(key: string): boolean {
    const result = this.cache.delete(key);
    if (result) {
      this.stats.size = this.calculateSize();
      this.stats.entries = this.cache.size;
    }
    return result;
  }

  invalidateByPrefix(prefix: string): number {
    let count = 0;
    const keysToDelete: string[] = [];

    Array.from(this.cache.keys()).forEach((key) => {
      if (key.startsWith(prefix)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => {
      this.cache.delete(key);
      count++;
    });

    this.stats.size = this.calculateSize();
    this.stats.entries = this.cache.size;
    return count;
  }

  invalidateByTag(tag: string): number {
    let count = 0;
    const keysToDelete: string[] = [];

    Array.from(this.cache.entries()).forEach(([key, entry]) => {
      if (entry.tags.includes(tag)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => {
      this.cache.delete(key);
      count++;
    });

    this.stats.size = this.calculateSize();
    this.stats.entries = this.cache.size;
    return count;
  }

  invalidateUserCache(userId: string): number {
    return this.invalidateByPrefix(`permissions:${userId}:`);
  }

  invalidateModuleCache(moduleCode: string): number {
    return this.invalidateByTag(`module:${moduleCode}`);
  }

  invalidateRoleCache(roleId: string): number {
    return this.invalidateByTag(`role:${roleId}`);
  }

  clear(): void {
    this.cache.clear();
    this.stats = {
      hits: 0,
      misses: 0,
      size: 0,
      entries: 0,
    };
  }

  getStats(): CacheStats {
    return { ...this.stats };
  }

  private calculateSize(): number {
    let size = 0;
    Array.from(this.cache.values()).forEach((entry) => {
      size += JSON.stringify(entry.data).length;
    });
    return size;
  }

  cleanExpired(): number {
    let count = 0;
    const now = Date.now();
    const keysToDelete: string[] = [];

    Array.from(this.cache.entries()).forEach(([key, entry]) => {
      const age = now - entry.timestamp;
      if (age > entry.ttl) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => {
      this.cache.delete(key);
      count++;
    });

    this.stats.size = this.calculateSize();
    this.stats.entries = this.cache.size;
    return count;
  }
}

const cacheTTL = parseInt(process.env.PERMISSION_CACHE_TTL || '300000', 10);
export const permissionCache = new PermissionCache(cacheTTL);

setInterval(() => {
  permissionCache.cleanExpired();
}, 60000);

export async function getCachedPermissions<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl?: number,
  tags?: string[]
): Promise<T> {
  const cached = permissionCache.get<T>(key);
  if (cached !== null) {
    return cached;
  }

  const data = await fetcher();
  permissionCache.set(key, data, ttl, tags);
  return data;
}

export async function getCachedUserContext<T>(
  userId: string,
  fetcher: () => Promise<T>,
  ttl?: number
): Promise<T> {
  const key = permissionCache.generateKey('context', userId);
  return getCachedPermissions(key, fetcher, ttl, [`user:${userId}`]);
}

export async function getCachedUserRoles<T>(
  userId: string,
  fetcher: () => Promise<T>,
  ttl?: number
): Promise<T> {
  const key = permissionCache.generateKey('roles', userId);
  return getCachedPermissions(key, fetcher, ttl, [`user:${userId}`, 'roles']);
}

export async function getCachedTeacherId(
  userId: string,
  fetcher: () => Promise<string | null>,
  ttl?: number
): Promise<string | null> {
  const key = permissionCache.generateKey('teacher-id', userId);
  return getCachedPermissions(key, fetcher, ttl, [`user:${userId}`]);
}

export function invalidateUserPermissions(userId: string): number {
  return permissionCache.invalidateByTag(`user:${userId}`);
}

export function invalidateAllRolesCache(): number {
  return permissionCache.invalidateByTag('roles');
}
