interface CacheItem<T> {
  data: T;
  timestamp: number;
  version: string;
  checksum: string;
  sessionId: string;
}

const CACHE_VERSION = '2.0.0';
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_KEYS = {
  MODULE_ACCESS: 'perm_ma',
  MODULE_PERMISSIONS: 'perm_mp',
  USER_ID: 'perm_uid',
  SESSION_ID: 'perm_sid',
} as const;

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

function generateChecksum(data: unknown, userId: string, sessionId: string): string {
  const payload = JSON.stringify({ data, userId, sessionId, version: CACHE_VERSION });
  return simpleHash(payload);
}

export class ClientPermissionCache {
  private useSessionStorage: boolean;
  private currentSessionId: string | null = null;

  constructor(useSessionStorage = true) {
    this.useSessionStorage = useSessionStorage;
  }

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  private getStorage(): Storage | null {
    if (!this.isBrowser()) {
      return null;
    }
    return this.useSessionStorage ? sessionStorage : localStorage;
  }

  private generateKey(prefix: string, userId: string, ...params: string[]): string {
    const sanitizedUserId = userId.replace(/[^a-zA-Z0-9-]/g, '');
    const sanitizedParams = params.map(p => p.replace(/[^a-zA-Z0-9-]/g, ''));
    return [prefix, sanitizedUserId, ...sanitizedParams].join(':');
  }

  setSessionId(sessionId: string): void {
    this.currentSessionId = sessionId;
    const storage = this.getStorage();
    if (storage) {
      storage.setItem(CACHE_KEYS.SESSION_ID, sessionId);
    }
  }

  getSessionId(): string | null {
    if (this.currentSessionId) return this.currentSessionId;
    const storage = this.getStorage();
    if (storage) {
      this.currentSessionId = storage.getItem(CACHE_KEYS.SESSION_ID);
    }
    return this.currentSessionId;
  }

  set<T>(key: string, data: T, userId: string): void {
    if (!this.isBrowser()) return;

    try {
      const storage = this.getStorage();
      if (!storage) return;

      const sessionId = this.getSessionId() || 'unknown';
      const checksum = generateChecksum(data, userId, sessionId);

      const item: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        version: CACHE_VERSION,
        checksum,
        sessionId,
      };
      storage.setItem(key, JSON.stringify(item));
    } catch (error) {
      console.error('Error setting cache:', error);
    }
  }

  get<T>(key: string, userId: string, ttl: number = CACHE_TTL_MS): T | null {
    if (!this.isBrowser()) return null;

    try {
      const storage = this.getStorage();
      if (!storage) return null;

      const itemStr = storage.getItem(key);
      if (!itemStr) return null;

      const item: CacheItem<T> = JSON.parse(itemStr);

      if (item.version !== CACHE_VERSION) {
        this.delete(key);
        return null;
      }

      const currentSessionId = this.getSessionId();
      if (currentSessionId && item.sessionId !== currentSessionId) {
        this.delete(key);
        return null;
      }

      const expectedChecksum = generateChecksum(item.data, userId, item.sessionId);
      if (item.checksum !== expectedChecksum) {
        console.warn('Cache integrity check failed, clearing entry');
        this.delete(key);
        return null;
      }

      const age = Date.now() - item.timestamp;
      if (age > ttl) {
        this.delete(key);
        return null;
      }

      return item.data;
    } catch (error) {
      console.error('Error getting cache:', error);
      return null;
    }
  }

  delete(key: string): void {
    if (!this.isBrowser()) return;

    try {
      const storage = this.getStorage();
      if (!storage) return;
      storage.removeItem(key);
    } catch (error) {
      console.error('Error deleting cache:', error);
    }
  }

  clear(): void {
    if (!this.isBrowser()) return;

    try {
      // Use invalidateAll() to only clear permission-related data
      // This preserves Supabase auth tokens and other app data
      this.invalidateAll();
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  clearUserCache(userId: string): void {
    if (!this.isBrowser()) return;

    try {
      const storage = this.getStorage();
      if (!storage) return;

      const keys: string[] = [];

      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.includes(userId)) {
          keys.push(key);
        }
      }

      keys.forEach(key => storage.removeItem(key));
    } catch (error) {
      console.error('Error clearing user cache:', error);
    }
  }

  clearByPrefix(prefix: string): void {
    if (!this.isBrowser()) return;

    try {
      const storage = this.getStorage();
      if (!storage) return;

      const keys: string[] = [];

      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(prefix)) {
          keys.push(key);
        }
      }

      keys.forEach(key => storage.removeItem(key));
    } catch (error) {
      console.error('Error clearing cache by prefix:', error);
    }
  }

  setModuleAccess(userId: string, modules: Record<string, boolean>): void {
    const key = this.generateKey(CACHE_KEYS.MODULE_ACCESS, userId);
    this.set(key, modules, userId);
  }

  getModuleAccess(userId: string): Record<string, boolean> | null {
    const key = this.generateKey(CACHE_KEYS.MODULE_ACCESS, userId);
    return this.get(key, userId);
  }

  clearModuleAccess(userId?: string): void {
    if (userId) {
      const key = this.generateKey(CACHE_KEYS.MODULE_ACCESS, userId);
      this.delete(key);
    } else {
      this.clearByPrefix(CACHE_KEYS.MODULE_ACCESS);
    }
  }

  setModulePermissions(userId: string, moduleCode: string, permissions: unknown): void {
    const sanitizedModuleCode = moduleCode.replace(/[^a-zA-Z0-9_-]/g, '');
    const key = this.generateKey(CACHE_KEYS.MODULE_PERMISSIONS, userId, sanitizedModuleCode);
    this.set(key, permissions, userId);
  }

  getModulePermissions(userId: string, moduleCode: string, ttl?: number): unknown | null {
    const sanitizedModuleCode = moduleCode.replace(/[^a-zA-Z0-9_-]/g, '');
    const key = this.generateKey(CACHE_KEYS.MODULE_PERMISSIONS, userId, sanitizedModuleCode);
    return this.get(key, userId, ttl);
  }

  clearModulePermissions(userId?: string, moduleCode?: string): void {
    if (userId && moduleCode) {
      const sanitizedModuleCode = moduleCode.replace(/[^a-zA-Z0-9_-]/g, '');
      const key = this.generateKey(CACHE_KEYS.MODULE_PERMISSIONS, userId, sanitizedModuleCode);
      this.delete(key);
    } else if (userId) {
      this.clearByPrefix(`${CACHE_KEYS.MODULE_PERMISSIONS}:${userId}`);
    } else {
      this.clearByPrefix(CACHE_KEYS.MODULE_PERMISSIONS);
    }
  }

  setCachedUserId(userId: string): void {
    const storage = this.getStorage();
    if (storage) {
      storage.setItem(CACHE_KEYS.USER_ID, userId);
    }
  }

  getCachedUserId(): string | null {
    const storage = this.getStorage();
    if (storage) {
      return storage.getItem(CACHE_KEYS.USER_ID);
    }
    return null;
  }

  clearIfUserChanged(currentUserId: string): void {
    const cachedUserId = this.getCachedUserId();
    if (cachedUserId && cachedUserId !== currentUserId) {
      this.clear();
      this.setCachedUserId(currentUserId);
    } else if (!cachedUserId) {
      this.setCachedUserId(currentUserId);
    }
  }

  invalidateAll(): void {
    this.clearByPrefix(CACHE_KEYS.MODULE_ACCESS);
    this.clearByPrefix(CACHE_KEYS.MODULE_PERMISSIONS);
    this.currentSessionId = null;
    const storage = this.getStorage();
    if (storage) {
      storage.removeItem(CACHE_KEYS.SESSION_ID);
    }
  }
}

export const clientCache = new ClientPermissionCache(true);
export const sessionCache = new ClientPermissionCache(true);
