'use client';

import { useRef, useCallback } from 'react';
import { preload } from 'swr';
import { authFetcher } from '@/lib/swr/fetcher';
import type { ModuleCode } from '@/lib/permissions/types';

const MODULE_API_ENDPOINTS: Partial<Record<ModuleCode, string[]>> = {
  STUDENTS: ['/api/students?page=1&limit=20'],
  TEACHERS: ['/api/teachers?page=1&limit=20'],
};

const PREFETCH_DELAY_MS = 150;

export function usePrefetchModule() {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const prefetchedRef = useRef<Set<string>>(new Set());

  const prefetchModule = useCallback((moduleCode: ModuleCode) => {
    const endpoints = MODULE_API_ENDPOINTS[moduleCode];
    if (!endpoints) return;

    const cacheKey = moduleCode;
    if (prefetchedRef.current.has(cacheKey)) return;

    endpoints.forEach((endpoint) => {
      preload(endpoint, authFetcher);
    });

    prefetchedRef.current.add(cacheKey);

    setTimeout(() => {
      prefetchedRef.current.delete(cacheKey);
    }, 5 * 60 * 1000);
  }, []);

  const handleMouseEnter = useCallback((moduleCode: ModuleCode) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      prefetchModule(moduleCode);
    }, PREFETCH_DELAY_MS);
  }, [prefetchModule]);

  const handleMouseLeave = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  return {
    handleMouseEnter,
    handleMouseLeave,
    prefetchModule,
  };
}
