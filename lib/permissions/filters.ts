import type { SupabaseClient } from '@supabase/supabase-js';
import type { Scope, UserContext, PermissionFilter } from './types';
import { buildUserContext } from './user-context';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(value: string): boolean {
  return UUID_REGEX.test(value);
}

function sanitizeUUIDs(ids: string[]): string[] {
  return ids.filter(id => isValidUUID(id));
}

function sanitizeUUID(id: string | undefined | null): string | null {
  if (!id || !isValidUUID(id)) return null;
  return id;
}

export function buildScopeFilter(
  scope: Scope,
  userContext: UserContext,
  tableName?: string
): Record<string, any> | null {
  switch (scope.code) {
    case 'none':
      return { id: 'impossible-match-000' };

    case 'own':
      return {
        or: `owner_id.eq.${userContext.user_id},created_by.eq.${userContext.user_id}`
      };

    case 'child':
      if (!userContext.children || userContext.children.length === 0) {
        return { id: 'impossible-match-000' };
      }
      return { student_id: { in: userContext.children } };

    case 'student':
      if (!userContext.mentees || userContext.mentees.length === 0) {
        return { id: 'impossible-match-000' };
      }
      return { student_id: { in: userContext.mentees } };

    case 'class_section':
      if (
        !userContext.assigned_class_sections ||
        userContext.assigned_class_sections.length === 0
      ) {
        return { id: 'impossible-match-000' };
      }
      return null;

    case 'class':
      if (!userContext.assigned_classes || userContext.assigned_classes.length === 0) {
        return { id: 'impossible-match-000' };
      }
      return { class_id: { in: userContext.assigned_classes } };

    case 'class_subject':
      if (
        !userContext.assigned_classes ||
        !userContext.assigned_subjects ||
        userContext.assigned_classes.length === 0 ||
        userContext.assigned_subjects.length === 0
      ) {
        return { id: 'impossible-match-000' };
      }
      return {
        class_id: { in: userContext.assigned_classes },
        subject_id: { in: userContext.assigned_subjects },
      };

    case 'section':
      if (!userContext.assigned_sections || userContext.assigned_sections.length === 0) {
        return { id: 'impossible-match-000' };
      }
      return { section_id: { in: userContext.assigned_sections } };

    case 'subject':
      if (!userContext.assigned_subjects || userContext.assigned_subjects.length === 0) {
        return { id: 'impossible-match-000' };
      }
      return { subject_id: { in: userContext.assigned_subjects } };

    case 'grade':
      if (!userContext.grade_id) {
        return { id: 'impossible-match-000' };
      }
      return { grade_id: userContext.grade_id };

    case 'medium':
      if (!userContext.medium_id) {
        return { id: 'impossible-match-000' };
      }
      return { medium_id: userContext.medium_id };

    case 'building':
      if (!userContext.building_id) {
        return { id: 'impossible-match-000' };
      }
      return { building_id: userContext.building_id };

    case 'department':
      if (!userContext.department_id) {
        return { id: 'impossible-match-000' };
      }
      return { department_id: userContext.department_id };

    case 'branch':
      if (!userContext.branch_id) {
        return { id: 'impossible-match-000' };
      }
      return { branch_id: userContext.branch_id };

    case 'all':
      return null;

    default:
      return { id: 'impossible-match-000' };
  }
}

export async function applyScopeFilter(
  query: any,
  scope: Scope,
  userContext: UserContext
): Promise<any> {
  const filter = buildScopeFilter(scope, userContext);

  if (!filter) {
    return query;
  }

  if (filter.or) {
    return query.or(filter.or);
  }

  for (const [key, value] of Object.entries(filter)) {
    if (typeof value === 'object' && value !== null && 'in' in value) {
      query = query.in(key, value.in);
    } else {
      query = query.eq(key, value);
    }
  }

  return query;
}

export function applyFieldFilter<T extends Record<string, any>>(
  data: T | T[],
  allowedFields: string[]
): T | T[] {
  if (allowedFields.includes('*')) {
    return data;
  }

  const filterObject = (obj: T): T => {
    const filtered: any = {};
    for (const field of allowedFields) {
      const parts = field.split('.');
      if (parts.length === 1) {
        if (field in obj) {
          filtered[field] = obj[field];
        }
      } else if (parts.length === 2) {
        const [table, column] = parts;
        if (column in obj) {
          filtered[column] = obj[column];
        }
      }
    }
    return filtered as T;
  };

  if (Array.isArray(data)) {
    return data.map(filterObject);
  }

  return filterObject(data);
}

export function filterRowsByScope<T extends Record<string, any>>(
  rows: T[],
  scope: Scope,
  userContext: UserContext
): T[] {
  if (scope.code === 'all') {
    return rows;
  }

  if (scope.code === 'none') {
    return [];
  }

  return rows.filter((row) => {
    switch (scope.code) {
      case 'own':
        return (
          row.owner_id === userContext.user_id ||
          row.created_by === userContext.user_id
        );

      case 'child':
        return !!(
          row.student_id &&
          userContext.children &&
          userContext.children.includes(row.student_id)
        );

      case 'student':
        return !!(
          row.student_id &&
          userContext.mentees &&
          userContext.mentees.includes(row.student_id)
        );

      case 'class_section':
        return !!(
          row.class_id &&
          row.section_id &&
          userContext.assigned_class_sections &&
          userContext.assigned_class_sections.some(
            (cs) =>
              cs.class_id === row.class_id && cs.section_id === row.section_id
          )
        );

      case 'class':
        return !!(
          row.class_id &&
          userContext.assigned_classes &&
          userContext.assigned_classes.includes(row.class_id)
        );

      case 'class_subject':
        return !!(
          row.class_id &&
          row.subject_id &&
          userContext.assigned_classes &&
          userContext.assigned_subjects &&
          userContext.assigned_classes.includes(row.class_id) &&
          userContext.assigned_subjects.includes(row.subject_id)
        );

      case 'section':
        return !!(
          row.section_id &&
          userContext.assigned_sections &&
          userContext.assigned_sections.includes(row.section_id)
        );

      case 'subject':
        return !!(
          row.subject_id &&
          userContext.assigned_subjects &&
          userContext.assigned_subjects.includes(row.subject_id)
        );

      case 'grade':
        return row.grade_id === userContext.grade_id;

      case 'medium':
        return row.medium_id === userContext.medium_id;

      case 'building':
        return row.building_id === userContext.building_id;

      case 'department':
        return row.department_id === userContext.department_id;

      case 'branch':
        return row.branch_id === userContext.branch_id;

      default:
        return false;
    }
  });
}

export function buildWhereClause(
  scope: Scope,
  userContext: UserContext
): string | null {
  const userId = sanitizeUUID(userContext.user_id);

  switch (scope.code) {
    case 'none':
      return 'FALSE';

    case 'own':
      if (!userId) return 'FALSE';
      return `(owner_id = '${userId}' OR created_by = '${userId}')`;

    case 'child': {
      const validChildren = sanitizeUUIDs(userContext.children || []);
      if (validChildren.length === 0) return 'FALSE';
      return `student_id IN (${validChildren.map((id) => `'${id}'`).join(',')})`;
    }

    case 'student': {
      const validMentees = sanitizeUUIDs(userContext.mentees || []);
      if (validMentees.length === 0) return 'FALSE';
      return `student_id IN (${validMentees.map((id) => `'${id}'`).join(',')})`;
    }

    case 'class': {
      const validClasses = sanitizeUUIDs(userContext.assigned_classes || []);
      if (validClasses.length === 0) return 'FALSE';
      return `class_id IN (${validClasses.map((id) => `'${id}'`).join(',')})`;
    }

    case 'section': {
      const validSections = sanitizeUUIDs(userContext.assigned_sections || []);
      if (validSections.length === 0) return 'FALSE';
      return `section_id IN (${validSections.map((id) => `'${id}'`).join(',')})`;
    }

    case 'subject': {
      const validSubjects = sanitizeUUIDs(userContext.assigned_subjects || []);
      if (validSubjects.length === 0) return 'FALSE';
      return `subject_id IN (${validSubjects.map((id) => `'${id}'`).join(',')})`;
    }

    case 'grade': {
      const gradeId = sanitizeUUID(userContext.grade_id);
      if (!gradeId) return 'FALSE';
      return `grade_id = '${gradeId}'`;
    }

    case 'medium': {
      const mediumId = sanitizeUUID(userContext.medium_id);
      if (!mediumId) return 'FALSE';
      return `medium_id = '${mediumId}'`;
    }

    case 'building': {
      const buildingId = sanitizeUUID(userContext.building_id);
      if (!buildingId) return 'FALSE';
      return `building_id = '${buildingId}'`;
    }

    case 'department': {
      const departmentId = sanitizeUUID(userContext.department_id);
      if (!departmentId) return 'FALSE';
      return `department_id = '${departmentId}'`;
    }

    case 'branch': {
      const branchId = sanitizeUUID(userContext.branch_id);
      if (!branchId) return 'FALSE';
      return `branch_id = '${branchId}'`;
    }

    case 'all':
      return null;

    default:
      return 'FALSE';
  }
}

export function getScopeFilterParameters(
  scope: Scope,
  userContext: UserContext
): Record<string, any> {
  const params: Record<string, any> = {};

  switch (scope.code) {
    case 'own':
      params.user_id = userContext.user_id;
      break;

    case 'child':
      params.children = userContext.children || [];
      break;

    case 'student':
      params.mentees = userContext.mentees || [];
      break;

    case 'class':
      params.assigned_classes = userContext.assigned_classes || [];
      break;

    case 'section':
      params.assigned_sections = userContext.assigned_sections || [];
      break;

    case 'subject':
      params.assigned_subjects = userContext.assigned_subjects || [];
      break;

    case 'grade':
      if (userContext.grade_id) params.grade_id = userContext.grade_id;
      break;

    case 'medium':
      if (userContext.medium_id) params.medium_id = userContext.medium_id;
      break;

    case 'building':
      if (userContext.building_id) params.building_id = userContext.building_id;
      break;

    case 'department':
      if (userContext.department_id) params.department_id = userContext.department_id;
      break;

    case 'branch':
      if (userContext.branch_id) params.branch_id = userContext.branch_id;
      break;
  }

  return params;
}
