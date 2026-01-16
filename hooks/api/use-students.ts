'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import useSWR from 'swr';
import { CACHE_TIMES } from '@/lib/swr';
import { StudentWithCurrentEnrollment } from '@/lib/types/students';
import { compareStudentData, getCacheVersionHash } from '@/lib/utils/data-comparison';

interface StudentListParams {
  page?: number;
  limit?: number;
  search?: string;
  section_id?: string;
  academic_year_id?: string;
  status?: string;
}

interface Pagination {
  totalPages: number;
  total: number;
  page: number;
}

interface UseStudentsResult {
  students: StudentWithCurrentEnrollment[];
  pagination: Pagination;
  permissions: any;
  isLoading: boolean;
  isValidating: boolean;
  error: any;
  mutate: () => Promise<any>;
}

interface UseStudentsWithSmartCacheResult extends UseStudentsResult {
  displayedStudents: StudentWithCurrentEnrollment[];
  hasNewChanges: boolean;
  refreshFromCache: () => void;
  dismissChanges: () => void;
}

const SYNC_INTERVAL = 2 * 60 * 1000;
const DEDUPING_INTERVAL = 30 * 1000;

export function useStudents(params: StudentListParams = {}): UseStudentsResult {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', params.page.toString());
  if (params.limit) searchParams.set('limit', params.limit.toString());
  if (params.search) searchParams.set('search', params.search);
  if (params.section_id) searchParams.set('section_id', params.section_id);
  if (params.academic_year_id) searchParams.set('academic_year_id', params.academic_year_id);
  if (params.status) searchParams.set('status', params.status);

  const queryString = searchParams.toString();
  const url = `/api/students${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, isValidating, mutate } = useSWR(url, {
    dedupingInterval: CACHE_TIMES.MEDIUM,
    revalidateIfStale: false,
    keepPreviousData: true,
  });

  return {
    students: data?.data || [],
    pagination: data?.pagination || { totalPages: 1, total: 0, page: 1 },
    permissions: data?.permissions || null,
    isLoading,
    isValidating,
    error,
    mutate,
  };
}

export function useStudentsWithSmartCache(
  params: StudentListParams = {}
): UseStudentsWithSmartCacheResult {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', params.page.toString());
  if (params.limit) searchParams.set('limit', params.limit.toString());
  if (params.search) searchParams.set('search', params.search);
  if (params.section_id) searchParams.set('section_id', params.section_id);
  if (params.academic_year_id) searchParams.set('academic_year_id', params.academic_year_id);
  if (params.status) searchParams.set('status', params.status);

  const queryString = searchParams.toString();
  const url = `/api/students${queryString ? `?${queryString}` : ''}`;

  const [displayedStudents, setDisplayedStudents] = useState<StudentWithCurrentEnrollment[]>([]);
  const [hasNewChanges, setHasNewChanges] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const cachedDataRef = useRef<StudentWithCurrentEnrollment[]>([]);
  const dismissedVersionRef = useRef<string | null>(null);
  const displayedVersionRef = useRef<string | null>(null);

  const { data, error, isLoading, isValidating, mutate } = useSWR(url, {
    dedupingInterval: DEDUPING_INTERVAL,
    revalidateIfStale: false,
    revalidateOnFocus: true,
    refreshInterval: SYNC_INTERVAL,
    keepPreviousData: true,
    onSuccess: (newData) => {
      const newStudents: StudentWithCurrentEnrollment[] = newData?.data || [];
      const newVersion = getCacheVersionHash(newStudents);

      cachedDataRef.current = newStudents;

      if (!isInitialized) {
        setDisplayedStudents(newStudents);
        displayedVersionRef.current = newVersion;
        setIsInitialized(true);
        return;
      }

      if (newVersion === displayedVersionRef.current) {
        return;
      }

      if (newVersion === dismissedVersionRef.current) {
        return;
      }

      const comparison = compareStudentData(displayedStudents, newStudents);

      if (comparison.hasChanges) {
        setHasNewChanges(true);
      }
    },
  });

  useEffect(() => {
    if (data?.data && !isInitialized) {
      const students = data.data as StudentWithCurrentEnrollment[];
      setDisplayedStudents(students);
      cachedDataRef.current = students;
      displayedVersionRef.current = getCacheVersionHash(students);
      setIsInitialized(true);
    }
  }, [data, isInitialized]);

  useEffect(() => {
    setIsInitialized(false);
    setHasNewChanges(false);
    dismissedVersionRef.current = null;
    displayedVersionRef.current = null;
  }, [url]);

  const refreshFromCache = useCallback(() => {
    const cached = cachedDataRef.current;
    setDisplayedStudents(cached);
    displayedVersionRef.current = getCacheVersionHash(cached);
    setHasNewChanges(false);
    dismissedVersionRef.current = null;
  }, []);

  const dismissChanges = useCallback(() => {
    const cachedVersion = getCacheVersionHash(cachedDataRef.current);
    dismissedVersionRef.current = cachedVersion;
    setHasNewChanges(false);
  }, []);

  return {
    students: data?.data || [],
    displayedStudents,
    pagination: data?.pagination || { totalPages: 1, total: 0, page: 1 },
    permissions: data?.permissions || null,
    isLoading,
    isValidating,
    error,
    mutate,
    hasNewChanges,
    refreshFromCache,
    dismissChanges,
  };
}

export function useStudent(studentId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    studentId ? `/api/students/${studentId}` : null,
    {
      dedupingInterval: CACHE_TIMES.MEDIUM,
      revalidateIfStale: false,
    }
  );

  return {
    student: data?.data || null,
    permissions: data?.permissions || null,
    isLoading,
    error,
    mutate,
  };
}

export function useStudentEnrollment(studentId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    studentId ? `/api/students/${studentId}/enrollment` : null,
    {
      dedupingInterval: CACHE_TIMES.MEDIUM,
      revalidateIfStale: false,
    }
  );

  return {
    enrollment: data?.data || null,
    isLoading,
    error,
    mutate,
  };
}

export function useStudentParents(studentId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    studentId ? `/api/student-parents/by-student/${studentId}` : null,
    {
      dedupingInterval: CACHE_TIMES.MEDIUM,
      revalidateIfStale: false,
    }
  );

  return {
    parents: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useParentsBySibling(studentId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    studentId ? `/api/parents/by-sibling/${studentId}` : null,
    {
      dedupingInterval: CACHE_TIMES.MEDIUM,
      revalidateIfStale: false,
    }
  );

  return {
    siblingParents: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useEnrollments(params?: { section_id?: string; academic_year_id?: string }) {
  const searchParams = new URLSearchParams();
  if (params?.section_id) searchParams.set('section_id', params.section_id);
  if (params?.academic_year_id) searchParams.set('academic_year_id', params.academic_year_id);

  const queryString = searchParams.toString();
  const url = `/api/enrollments${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, mutate } = useSWR(url, {
    dedupingInterval: CACHE_TIMES.MEDIUM,
    revalidateIfStale: false,
  });

  return {
    enrollments: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}
