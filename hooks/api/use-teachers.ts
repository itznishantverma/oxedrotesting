'use client';

import useSWR from 'swr';
import { CACHE_TIMES } from '@/lib/swr';

interface EmploymentType {
  id: string;
  name: string;
  description?: string;
}

interface TeacherListParams {
  page?: number;
  limit?: number;
  search?: string;
  employment_type_id?: string;
  status?: string;
  designation?: string;
}

export function useEmploymentTypes() {
  const { data, error, isLoading, mutate } = useSWR<{ data: EmploymentType[] }>(
    '/api/employment-types',
    {
      dedupingInterval: CACHE_TIMES.LONG,
      revalidateIfStale: false,
    }
  );

  return {
    employmentTypes: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useTeachers(params: TeacherListParams = {}) {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', params.page.toString());
  if (params.limit) searchParams.set('limit', params.limit.toString());
  if (params.search) searchParams.set('search', params.search);
  if (params.employment_type_id) searchParams.set('employment_type_id', params.employment_type_id);
  if (params.status) searchParams.set('status', params.status);
  if (params.designation) searchParams.set('designation', params.designation);

  const queryString = searchParams.toString();
  const url = `/api/teachers${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, isValidating, mutate } = useSWR(url, {
    dedupingInterval: CACHE_TIMES.MEDIUM,
    revalidateIfStale: false,
    keepPreviousData: true,
  });

  return {
    teachers: data?.data || [],
    pagination: data?.pagination || { totalPages: 1, total: 0, page: 1 },
    isLoading,
    isValidating,
    error,
    mutate,
  };
}

export function useTeacher(teacherId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    teacherId ? `/api/teachers/${teacherId}` : null,
    {
      dedupingInterval: CACHE_TIMES.MEDIUM,
      revalidateIfStale: false,
    }
  );

  return {
    teacher: data?.data || null,
    permissions: data?.permissions || null,
    isLoading,
    error,
    mutate,
  };
}

export function useClassTeachers(params?: { academic_year_id?: string; section_id?: string }) {
  const searchParams = new URLSearchParams();
  if (params?.academic_year_id) searchParams.set('academic_year_id', params.academic_year_id);
  if (params?.section_id) searchParams.set('section_id', params.section_id);

  const queryString = searchParams.toString();
  const url = `/api/class-teachers${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, mutate } = useSWR(url, {
    dedupingInterval: CACHE_TIMES.MEDIUM,
    revalidateIfStale: false,
  });

  return {
    classTeachers: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useSubjectTeachers(params?: {
  academic_year_id?: string;
  section_id?: string;
  subject_id?: string;
  teacher_id?: string;
}) {
  const searchParams = new URLSearchParams();
  if (params?.academic_year_id) searchParams.set('academic_year_id', params.academic_year_id);
  if (params?.section_id) searchParams.set('section_id', params.section_id);
  if (params?.subject_id) searchParams.set('subject_id', params.subject_id);
  if (params?.teacher_id) searchParams.set('teacher_id', params.teacher_id);

  const queryString = searchParams.toString();
  const url = `/api/subject-teachers${queryString ? `?${queryString}` : ''}`;

  const { data, error, isLoading, mutate } = useSWR(url, {
    dedupingInterval: CACHE_TIMES.MEDIUM,
    revalidateIfStale: false,
  });

  return {
    subjectTeachers: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}
