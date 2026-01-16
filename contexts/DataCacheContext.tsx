'use client';

import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { useSWRConfig } from 'swr';

interface CacheMetadata {
  lastFetchedAt: number;
  isRefreshing: boolean;
}

type ModuleKey = 'students' | 'teachers' | 'parents' | 'enrollments' | 'academic';

interface DataCacheContextType {
  getCacheMetadata: (module: ModuleKey) => CacheMetadata | null;
  updateCacheTimestamp: (module: ModuleKey) => void;
  refreshModule: (module: ModuleKey) => Promise<void>;
  isRefreshing: (module: ModuleKey) => boolean;
  getLastUpdatedText: (module: ModuleKey) => { relative: string; exact: string } | null;
}

const DataCacheContext = createContext<DataCacheContextType | null>(null);

const MODULE_API_PATTERNS: Record<ModuleKey, string> = {
  students: '/api/students',
  teachers: '/api/teachers',
  parents: '/api/parents',
  enrollments: '/api/enrollments',
  academic: '/api/academic',
};

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 10) return 'just now';
  if (diffSeconds < 60) return `${diffSeconds} seconds ago`;
  if (diffMinutes === 1) return '1 minute ago';
  if (diffMinutes < 60) return `${diffMinutes} minutes ago`;
  if (diffHours === 1) return '1 hour ago';
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return 'yesterday';
  return `${diffDays} days ago`;
}

function formatExactTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  const timeStr = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  if (isToday) {
    return `Today at ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `Yesterday at ${timeStr}`;
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  }) + ` at ${timeStr}`;
}

export function DataCacheProvider({ children }: { children: React.ReactNode }) {
  const { mutate } = useSWRConfig();
  const [cacheMetadata, setCacheMetadata] = useState<Record<ModuleKey, CacheMetadata>>(() => ({
    students: { lastFetchedAt: 0, isRefreshing: false },
    teachers: { lastFetchedAt: 0, isRefreshing: false },
    parents: { lastFetchedAt: 0, isRefreshing: false },
    enrollments: { lastFetchedAt: 0, isRefreshing: false },
    academic: { lastFetchedAt: 0, isRefreshing: false },
  }));
  const [, setTick] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTick(t => t + 1);
    }, 60000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const getCacheMetadata = useCallback((module: ModuleKey): CacheMetadata | null => {
    return cacheMetadata[module] || null;
  }, [cacheMetadata]);

  const updateCacheTimestamp = useCallback((module: ModuleKey) => {
    setCacheMetadata(prev => ({
      ...prev,
      [module]: {
        ...prev[module],
        lastFetchedAt: Date.now(),
        isRefreshing: false,
      },
    }));
  }, []);

  const refreshModule = useCallback(async (module: ModuleKey) => {
    const pattern = MODULE_API_PATTERNS[module];
    if (!pattern) return;

    setCacheMetadata(prev => ({
      ...prev,
      [module]: {
        ...prev[module],
        isRefreshing: true,
      },
    }));

    try {
      await mutate(
        (key) => typeof key === 'string' && key.startsWith(pattern),
        undefined,
        { revalidate: true }
      );

      setCacheMetadata(prev => ({
        ...prev,
        [module]: {
          lastFetchedAt: Date.now(),
          isRefreshing: false,
        },
      }));
    } catch (error) {
      setCacheMetadata(prev => ({
        ...prev,
        [module]: {
          ...prev[module],
          isRefreshing: false,
        },
      }));
    }
  }, [mutate]);

  const isRefreshing = useCallback((module: ModuleKey): boolean => {
    return cacheMetadata[module]?.isRefreshing ?? false;
  }, [cacheMetadata]);

  const getLastUpdatedText = useCallback((module: ModuleKey): { relative: string; exact: string } | null => {
    const metadata = cacheMetadata[module];
    if (!metadata || metadata.lastFetchedAt === 0) return null;

    return {
      relative: formatRelativeTime(metadata.lastFetchedAt),
      exact: formatExactTime(metadata.lastFetchedAt),
    };
  }, [cacheMetadata]);

  return (
    <DataCacheContext.Provider
      value={{
        getCacheMetadata,
        updateCacheTimestamp,
        refreshModule,
        isRefreshing,
        getLastUpdatedText,
      }}
    >
      {children}
    </DataCacheContext.Provider>
  );
}

export function useDataCache() {
  const context = useContext(DataCacheContext);
  if (!context) {
    throw new Error('useDataCache must be used within a DataCacheProvider');
  }
  return context;
}

export type { ModuleKey };
