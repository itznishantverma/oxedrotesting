'use client';

import { useState, useCallback, useMemo } from 'react';
import { StudentWithCurrentEnrollment } from '@/lib/types/students';

interface UseStudentSelectionReturn {
  selectedIds: Set<string>;
  isAllSelected: boolean;
  isIndeterminate: boolean;
  selectedCount: number;
  selectStudent: (id: string, selected: boolean) => void;
  selectAll: (students: StudentWithCurrentEnrollment[], selected: boolean) => void;
  clearSelection: () => void;
  getSelectedStudents: (students: StudentWithCurrentEnrollment[]) => StudentWithCurrentEnrollment[];
}

export function useStudentSelection(): UseStudentSelectionReturn {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const selectStudent = useCallback((id: string, selected: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (selected) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const selectAll = useCallback((students: StudentWithCurrentEnrollment[], selected: boolean) => {
    if (selected) {
      setSelectedIds(new Set(students.map((s) => s.id)));
    } else {
      setSelectedIds(new Set());
    }
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const getSelectedStudents = useCallback(
    (students: StudentWithCurrentEnrollment[]) => {
      return students.filter((s) => selectedIds.has(s.id));
    },
    [selectedIds]
  );

  const selectedCount = useMemo(() => selectedIds.size, [selectedIds]);

  return {
    selectedIds,
    isAllSelected: false,
    isIndeterminate: false,
    selectedCount,
    selectStudent,
    selectAll,
    clearSelection,
    getSelectedStudents,
  };
}

export function useSelectionState(
  selectedIds: Set<string>,
  totalCount: number
): { isAllSelected: boolean; isIndeterminate: boolean } {
  const isAllSelected = totalCount > 0 && selectedIds.size === totalCount;
  const isIndeterminate = selectedIds.size > 0 && selectedIds.size < totalCount;
  return { isAllSelected, isIndeterminate };
}
