'use client';

import { SWRConfig, Cache } from 'swr';
import { authFetcher } from './fetcher';
import { checkAndMigrateCacheVersion, initializeCacheVersion } from '@/lib/cache-utils';

export const CACHE_TIMES = {
  SHORT: 1 * 60 * 1000,
  MEDIUM: 5 * 60 * 1000,
  LONG: 10 * 60 * 1000,
} as const;

const STORAGE_KEY = 'swr-cache';

function localStorageProvider(): Cache<any> {
  if (typeof window === 'undefined') {
    return new Map();
  }

  const cacheWasCleared = checkAndMigrateCacheVersion();

  let storedData: [string, any][] = [];
  if (!cacheWasCleared) {
    try {
      storedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      storedData = [];
    }
  }

  initializeCacheVersion();

  const map = new Map<string, any>(storedData);

  const saveToStorage = () => {
    const entries: [string, any][] = [];
    map.forEach((value, key) => {
      if (typeof key === 'string' && !key.includes('/api/permissions/')) {
        entries.push([key, value]);
      }
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
    }
  };

  window.addEventListener('beforeunload', saveToStorage);

  setInterval(saveToStorage, 30000);

  const originalSet = map.set.bind(map);
  map.set = (key: string, value: any) => {
    const result = originalSet(key, value);
    return result;
  };

  return map as Cache<any>;
}

interface SWRProviderProps {
  children: React.ReactNode;
}

export function SWRProvider({ children }: SWRProviderProps) {
  return (
    <SWRConfig
      value={{
        fetcher: authFetcher,
        provider: localStorageProvider,
        revalidateOnFocus: false,
        revalidateOnReconnect: true,
        revalidateIfStale: true,
        keepPreviousData: true,
        dedupingInterval: CACHE_TIMES.SHORT,
        errorRetryCount: 2,
        errorRetryInterval: 3000,
        shouldRetryOnError: (error) => {
          if (error?.status === 401 || error?.status === 403) {
            return false;
          }
          return true;
        },
      }}
    >
      {children}
    </SWRConfig>
  );
}
