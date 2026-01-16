'use client';

const SWR_CACHE_KEY = 'swr-cache';
const CACHE_VERSION_KEY = 'app-cache-version';
const CURRENT_CACHE_VERSION = '1.0.0';

const PERMISSION_PREFIXES = ['perm_ma', 'perm_mp', 'perm_uid', 'perm_sid'];

export function clearSWRCache(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(SWR_CACHE_KEY);
  } catch (error) {
    console.error('Error clearing SWR cache:', error);
  }
}

export function clearPermissionCache(): void {
  if (typeof window === 'undefined') return;

  try {
    const keysToRemove: string[] = [];

    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && PERMISSION_PREFIXES.some(prefix => key.startsWith(prefix))) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => sessionStorage.removeItem(key));

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && PERMISSION_PREFIXES.some(prefix => key.startsWith(prefix))) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => localStorage.removeItem(key));
  } catch (error) {
    console.error('Error clearing permission cache:', error);
  }
}

export function clearAllAppCache(): void {
  if (typeof window === 'undefined') return;

  try {
    clearSWRCache();
    clearPermissionCache();
    localStorage.removeItem(CACHE_VERSION_KEY);
  } catch (error) {
    console.error('Error clearing all app cache:', error);
  }
}

export function checkAndMigrateCacheVersion(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const storedVersion = localStorage.getItem(CACHE_VERSION_KEY);

    if (storedVersion !== CURRENT_CACHE_VERSION) {
      clearSWRCache();
      clearPermissionCache();
      localStorage.setItem(CACHE_VERSION_KEY, CURRENT_CACHE_VERSION);
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking cache version:', error);
    return false;
  }
}

export function initializeCacheVersion(): void {
  if (typeof window === 'undefined') return;

  try {
    const storedVersion = localStorage.getItem(CACHE_VERSION_KEY);
    if (!storedVersion) {
      localStorage.setItem(CACHE_VERSION_KEY, CURRENT_CACHE_VERSION);
    }
  } catch (error) {
    console.error('Error initializing cache version:', error);
  }
}
