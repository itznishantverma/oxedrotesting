'use client';

import { useSWRConfig } from 'swr';

export function useMutateCache() {
  const { mutate } = useSWRConfig();

  const mutateStudents = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/students'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateTeachers = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/teachers'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateParents = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/parents'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateEnrollments = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/enrollments'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateAcademicData = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/academic'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateClassTeachers = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/class-teachers'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateSubjectTeachers = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/subject-teachers'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateSectionSubjects = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/section-subjects'),
      undefined,
      { revalidate: true }
    );
  };

  const mutateStudentParents = () => {
    mutate(
      (key) => typeof key === 'string' && key.startsWith('/api/student-parents'),
      undefined,
      { revalidate: true }
    );
  };

  const invalidateAllCache = () => {
    mutate(() => true, undefined, { revalidate: true });
  };

  return {
    mutateStudents,
    mutateTeachers,
    mutateParents,
    mutateEnrollments,
    mutateAcademicData,
    mutateClassTeachers,
    mutateSubjectTeachers,
    mutateSectionSubjects,
    mutateStudentParents,
    invalidateAllCache,
  };
}
