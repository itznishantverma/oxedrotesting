'use client';

import useSWR from 'swr';
import { CACHE_TIMES } from '@/lib/swr';

interface AcademicYear {
  id: string;
  year_name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

interface AcademicClass {
  id: string;
  class_name: string;
  display_order: number;
}

interface AcademicSection {
  id: string;
  section_name: string;
  academic_class_id: string;
  academic_classes?: AcademicClass;
}

interface Subject {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
}

export function useAcademicYears() {
  const { data, error, isLoading, mutate } = useSWR<{ data: AcademicYear[] }>(
    '/api/academic/years',
    {
      dedupingInterval: CACHE_TIMES.LONG,
      revalidateIfStale: false,
    }
  );

  return {
    academicYears: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useAcademicClasses() {
  const { data, error, isLoading, mutate } = useSWR<{ data: AcademicClass[] }>(
    '/api/academic/classes',
    {
      dedupingInterval: CACHE_TIMES.LONG,
      revalidateIfStale: false,
    }
  );

  return {
    classes: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useAcademicSections() {
  const { data, error, isLoading, mutate } = useSWR<{ data: AcademicSection[] }>(
    '/api/academic/sections',
    {
      dedupingInterval: CACHE_TIMES.LONG,
      revalidateIfStale: false,
    }
  );

  return {
    sections: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useSubjects() {
  const { data, error, isLoading, mutate } = useSWR<{ data: Subject[] }>(
    '/api/subjects',
    {
      dedupingInterval: CACHE_TIMES.LONG,
      revalidateIfStale: false,
    }
  );

  return {
    subjects: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useSectionSubjects(sectionId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    sectionId ? `/api/section-subjects?section_id=${sectionId}` : null,
    {
      dedupingInterval: CACHE_TIMES.MEDIUM,
      revalidateIfStale: false,
    }
  );

  return {
    sectionSubjects: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}

export function useAvailableSubjectsForSection(sectionId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    sectionId ? `/api/section-subjects/available?section_id=${sectionId}` : null,
    {
      dedupingInterval: CACHE_TIMES.MEDIUM,
      revalidateIfStale: false,
    }
  );

  return {
    availableSubjects: data?.data || [],
    isLoading,
    error,
    mutate,
  };
}
