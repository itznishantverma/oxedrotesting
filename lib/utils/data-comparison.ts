import { StudentWithCurrentEnrollment } from '@/lib/types/students';

export interface DataChangeResult {
  hasChanges: boolean;
  added: number;
  removed: number;
  updated: number;
  cacheVersion: string;
}

function generateCacheVersion(data: StudentWithCurrentEnrollment[]): string {
  if (!data || data.length === 0) return '0';

  const relevantData = data.map(student => ({
    id: student.id,
    admission_number: student.admission_number,
    first_name: student.first_name,
    middle_name: student.middle_name,
    last_name: student.last_name,
    enrollment: student.current_enrollment ? {
      class_name: student.current_enrollment.class_name,
      section_name: student.current_enrollment.section_name,
      roll_number: student.current_enrollment.roll_number,
      status: student.current_enrollment.status,
    } : null,
  }));

  return JSON.stringify(relevantData);
}

export function compareStudentData(
  oldData: StudentWithCurrentEnrollment[] | null,
  newData: StudentWithCurrentEnrollment[]
): DataChangeResult {
  const newVersion = generateCacheVersion(newData);

  if (!oldData || oldData.length === 0) {
    return {
      hasChanges: newData.length > 0,
      added: newData.length,
      removed: 0,
      updated: 0,
      cacheVersion: newVersion,
    };
  }

  const oldVersion = generateCacheVersion(oldData);

  if (oldVersion === newVersion) {
    return {
      hasChanges: false,
      added: 0,
      removed: 0,
      updated: 0,
      cacheVersion: newVersion,
    };
  }

  const oldIds = new Set(oldData.map(s => s.id));
  const newIds = new Set(newData.map(s => s.id));

  let added = 0;
  let removed = 0;
  let updated = 0;

  for (const id of newIds) {
    if (!oldIds.has(id)) {
      added++;
    }
  }

  for (const id of oldIds) {
    if (!newIds.has(id)) {
      removed++;
    }
  }

  const oldMap = new Map(oldData.map(s => [s.id, s]));
  for (const newStudent of newData) {
    const oldStudent = oldMap.get(newStudent.id);
    if (oldStudent) {
      if (hasStudentChanged(oldStudent, newStudent)) {
        updated++;
      }
    }
  }

  return {
    hasChanges: added > 0 || removed > 0 || updated > 0,
    added,
    removed,
    updated,
    cacheVersion: newVersion,
  };
}

function hasStudentChanged(
  oldStudent: StudentWithCurrentEnrollment,
  newStudent: StudentWithCurrentEnrollment
): boolean {
  if (
    oldStudent.admission_number !== newStudent.admission_number ||
    oldStudent.first_name !== newStudent.first_name ||
    oldStudent.middle_name !== newStudent.middle_name ||
    oldStudent.last_name !== newStudent.last_name
  ) {
    return true;
  }

  const oldEnrollment = oldStudent.current_enrollment;
  const newEnrollment = newStudent.current_enrollment;

  if (!oldEnrollment && !newEnrollment) {
    return false;
  }

  if (!oldEnrollment || !newEnrollment) {
    return true;
  }

  return (
    oldEnrollment.class_name !== newEnrollment.class_name ||
    oldEnrollment.section_name !== newEnrollment.section_name ||
    oldEnrollment.roll_number !== newEnrollment.roll_number ||
    oldEnrollment.status !== newEnrollment.status
  );
}

export function getCacheVersionHash(data: StudentWithCurrentEnrollment[]): string {
  return generateCacheVersion(data);
}
