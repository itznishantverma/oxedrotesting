'use client';

import useSWR from 'swr';

const CACHE_TIME_MEDIUM = 60 * 1000;

interface ParentListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export function useParents(params: ParentListParams = {}) {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', params.page.toString());
  if (params.limit) searchParams.set('limit', params.limit.toString());
  if (params.search) searchParams.set('search', params.search);

  const queryString = searchParams.toString();
  const url = `/api/parents${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, mutate } = useSWR(url, {
    dedupingInterval: CACHE_TIME_MEDIUM,
  });

  return {
    parents: data?.data || [],
    pagination: data?.pagination || { totalPages: 1, total: 0, page: 1 },
    isLoading,
    error,
    mutate,
  };
}

export function useParent(parentId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    parentId ? `/api/parents/${parentId}` : null,
    {
      dedupingInterval: 30000,
    }
  );

  return {
    parent: data?.data || null,
    isLoading,
    error,
    mutate,
  };
}

export function useParentSearch(query?: string) {
  const { data, error, isLoading, mutate } = useSWR(
    query && query.length >= 2 ? `/api/parents/search?query=${encodeURIComponent(query)}` : null,
    {
      dedupingInterval: 10000,
    }
  );

  return {
    results: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}
