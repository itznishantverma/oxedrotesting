import type { SupabaseClient } from '@supabase/supabase-js';
import type { Scope, UserContext } from './types';
import { buildUserContext } from './user-context';
import { isSuperAdmin } from './db';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export interface ScopeFilterResult {
  shouldFilter: boolean;
  userContext: UserContext | null;
  isSuperAdmin: boolean;
}

export async function prepareScopeFilter(
  userId: string,
  scope: Scope | null,
  supabase: SupabaseClient
): Promise<ScopeFilterResult> {
  if (!scope || scope.code === 'none') {
    return { shouldFilter: true, userContext: null, isSuperAdmin: false };
  }

  const userIsSuperAdmin = await isSuperAdmin(userId, supabase);

  if (scope.code === 'all' && userIsSuperAdmin) {
    return { shouldFilter: false, userContext: null, isSuperAdmin: true };
  }

  const userContext = await buildUserContext(userId);

  return {
    shouldFilter: scope.code !== 'all',
    userContext,
    isSuperAdmin: userIsSuperAdmin,
  };
}

export async function getAccessibleStudentIdsByScope(
  userId: string,
  scope: Scope | null,
  userContext: UserContext,
  supabase: SupabaseClient
): Promise<string[] | null> {
  if (!scope) return [];

  if (scope.code === 'all') {
    return null;
  }

  const { data: studentAccess } = await supabase
    .from('user_student_access')
    .select('student_id')
    .eq('user_id', userId);

  if (studentAccess && studentAccess.length > 0) {
    return studentAccess.map((row: any) => row.student_id);
  }

  switch (scope.code) {
    case 'none':
      return [];

    case 'own':
      return [];

    case 'child':
      return userContext.children || [];

    case 'student':
      return userContext.mentees || [];

    case 'section':
    case 'class':
    case 'class_section':
      return await getStudentsByAssignments(userId, scope, userContext, supabase);

    default:
      return [];
  }
}

async function getStudentsByAssignments(
  userId: string,
  scope: Scope,
  userContext: UserContext,
  supabase: SupabaseClient
): Promise<string[]> {
  const sectionIds = userContext.assigned_sections || [];

  if (sectionIds.length === 0) {
    return [];
  }

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('student_id')
    .in('academic_section_id', sectionIds)
    .eq('status', 'active');

  if (!enrollments || enrollments.length === 0) {
    return [];
  }

  return [...new Set(enrollments.map((e: any) => e.student_id))];
}

export function applyStudentIdFilter(
  query: any,
  studentIds: string[] | null
): any {
  if (studentIds === null) {
    return query;
  }

  if (studentIds.length === 0) {
    return query.eq('id', '00000000-0000-0000-0000-000000000000');
  }

  return query.in('id', studentIds);
}

export async function canAccessStudent(
  userId: string,
  studentId: string,
  scope: Scope | null,
  supabase: SupabaseClient
): Promise<boolean> {
  if (!isValidUUID(userId) || !isValidUUID(studentId)) {
    return false;
  }

  if (!scope || scope.code === 'none') {
    return false;
  }

  const userIsSuperAdmin = await isSuperAdmin(userId, supabase);
  if (scope.code === 'all' && userIsSuperAdmin) {
    return true;
  }

  if (scope.code === 'all') {
    return true;
  }

  const { data: directAccess } = await supabase
    .from('user_student_access')
    .select('id')
    .eq('user_id', userId)
    .eq('student_id', studentId)
    .maybeSingle();

  if (directAccess) {
    return true;
  }

  const userContext = await buildUserContext(userId);

  switch (scope.code) {
    case 'child':
      return userContext.children?.includes(studentId) || false;

    case 'student':
      return userContext.mentees?.includes(studentId) || false;

    case 'section':
    case 'class':
    case 'class_section': {
      const sectionIds = userContext.assigned_sections || [];
      if (sectionIds.length === 0) return false;

      const { data: enrollment } = await supabase
        .from('enrollments')
        .select('id')
        .eq('student_id', studentId)
        .in('academic_section_id', sectionIds)
        .eq('status', 'active')
        .maybeSingle();

      return !!enrollment;
    }

    default:
      return false;
  }
}

export async function canAccessAllStudents(
  userId: string,
  studentIds: string[],
  scope: Scope | null,
  supabase: SupabaseClient
): Promise<{ canAccess: boolean; deniedIds: string[] }> {
  if (studentIds.length === 0) {
    return { canAccess: true, deniedIds: [] };
  }

  if (!scope || scope.code === 'none') {
    return { canAccess: false, deniedIds: studentIds };
  }

  const userIsSuperAdmin = await isSuperAdmin(userId, supabase);
  if (scope.code === 'all' && userIsSuperAdmin) {
    return { canAccess: true, deniedIds: [] };
  }

  if (scope.code === 'all') {
    return { canAccess: true, deniedIds: [] };
  }

  const userContext = await buildUserContext(userId);
  const accessibleIds = await getAccessibleStudentIdsByScope(userId, scope, userContext, supabase);

  if (accessibleIds === null) {
    return { canAccess: true, deniedIds: [] };
  }

  const accessibleSet = new Set(accessibleIds);
  const deniedIds = studentIds.filter((id) => !accessibleSet.has(id));

  return {
    canAccess: deniedIds.length === 0,
    deniedIds,
  };
}

export function sanitizeSearchInput(input: string): string {
  if (!input) return '';

  return input
    .replace(/[%_\\]/g, (char) => `\\${char}`)
    .replace(/['"]/g, '')
    .trim()
    .slice(0, 100);
}

export async function getAccessibleTeacherIds(
  userId: string,
  scope: Scope | null,
  userContext: UserContext,
  supabase: SupabaseClient
): Promise<string[] | null> {
  if (!scope) return [];

  if (scope.code === 'all') {
    return null;
  }

  switch (scope.code) {
    case 'none':
      return [];

    case 'own': {
      const { data: teacher } = await supabase
        .from('teachers')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      return teacher ? [(teacher as any).id] : [];
    }

    case 'department': {
      if (!userContext.department_id) return [];
      const { data: teachers } = await supabase
        .from('teachers')
        .select('id')
        .eq('department', userContext.department_id)
        .eq('is_active', true);
      return teachers?.map((t: any) => t.id) || [];
    }

    default:
      return [];
  }
}

export function applyTeacherIdFilter(
  query: any,
  teacherIds: string[] | null
): any {
  if (teacherIds === null) {
    return query;
  }

  if (teacherIds.length === 0) {
    return query.eq('id', '00000000-0000-0000-0000-000000000000');
  }

  return query.in('id', teacherIds);
}

export async function canAccessTeacher(
  userId: string,
  teacherId: string,
  scope: Scope | null,
  supabase: SupabaseClient
): Promise<boolean> {
  if (!isValidUUID(userId) || !isValidUUID(teacherId)) {
    return false;
  }

  if (!scope || scope.code === 'none') {
    return false;
  }

  const userIsSuperAdmin = await isSuperAdmin(userId, supabase);
  if (scope.code === 'all' && userIsSuperAdmin) {
    return true;
  }

  if (scope.code === 'all') {
    return true;
  }

  const userContext = await buildUserContext(userId);

  switch (scope.code) {
    case 'own': {
      const { data: teacher } = await supabase
        .from('teachers')
        .select('user_id')
        .eq('id', teacherId)
        .maybeSingle();
      return (teacher as any)?.user_id === userId;
    }

    case 'department': {
      if (!userContext.department_id) return false;
      const { data: teacher } = await supabase
        .from('teachers')
        .select('department')
        .eq('id', teacherId)
        .maybeSingle();
      return (teacher as any)?.department === userContext.department_id;
    }

    default:
      return false;
  }
}

export async function getAccessibleParentIds(
  userId: string,
  scope: Scope | null,
  userContext: UserContext,
  supabase: SupabaseClient
): Promise<string[] | null> {
  if (!scope) return [];

  if (scope.code === 'all') {
    return null;
  }

  switch (scope.code) {
    case 'none':
      return [];

    case 'own': {
      const { data: parent } = await supabase
        .from('parents')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      return parent ? [(parent as any).id] : [];
    }

    case 'child': {
      const childIds = userContext.children || [];
      if (childIds.length === 0) return [];

      const { data: studentParents } = await supabase
        .from('student_parents')
        .select('parent_id')
        .in('student_id', childIds);

      const parentIds = [...new Set(studentParents?.map((sp: any) => sp.parent_id) || [])];
      return parentIds;
    }

    case 'section':
    case 'class': {
      const accessibleStudentIds = await getAccessibleStudentIdsByScope(userId, scope, userContext, supabase);
      if (!accessibleStudentIds || accessibleStudentIds.length === 0) return [];

      const { data: studentParents } = await supabase
        .from('student_parents')
        .select('parent_id')
        .in('student_id', accessibleStudentIds);

      const parentIds = [...new Set(studentParents?.map((sp: any) => sp.parent_id) || [])];
      return parentIds;
    }

    default:
      return [];
  }
}

export function applyParentIdFilter(
  query: any,
  parentIds: string[] | null
): any {
  if (parentIds === null) {
    return query;
  }

  if (parentIds.length === 0) {
    return query.eq('id', '00000000-0000-0000-0000-000000000000');
  }

  return query.in('id', parentIds);
}

export async function canAccessParent(
  userId: string,
  parentId: string,
  scope: Scope | null,
  supabase: SupabaseClient
): Promise<boolean> {
  if (!isValidUUID(userId) || !isValidUUID(parentId)) {
    return false;
  }

  if (!scope || scope.code === 'none') {
    return false;
  }

  const userIsSuperAdmin = await isSuperAdmin(userId, supabase);
  if (scope.code === 'all' && userIsSuperAdmin) {
    return true;
  }

  if (scope.code === 'all') {
    return true;
  }

  const userContext = await buildUserContext(userId);
  const accessibleParentIds = await getAccessibleParentIds(userId, scope, userContext, supabase);

  if (accessibleParentIds === null) {
    return true;
  }

  return accessibleParentIds.includes(parentId);
}
