import type { SupabaseClient } from '@supabase/supabase-js';
import {
  fetchUserRoles,
  fetchRolePermissions,
  fetchModuleByCode,
  fetchActionByCode,
  fetchScopeByCode,
  fetchUserModuleAccess,
} from './db';
import { buildUserContext } from './user-context';
import { permissionCache, getCachedPermissions } from './cache';
import type {
  PermissionsByAction,
  PermissionCheckResult,
  ModuleCode,
  ActionCode,
  Scope,
  Permission,
  UserContext,
  ResolvedPermissions,
  Role,
} from './types';

export async function resolveUserPermissions(
  userId: string,
  moduleCode: ModuleCode,
  userContext?: UserContext,
  supabase?: SupabaseClient,
  preloadedRoles?: Role[]
): Promise<PermissionsByAction> {
  try {
    const cacheKey = permissionCache.generateKey('permissions', userId, moduleCode);
    const tags = [`user:${userId}`, `module:${moduleCode}`];

    return await getCachedPermissions(
      cacheKey,
      async () => {
        const roles = preloadedRoles || await fetchUserRoles(userId, supabase);
        if (roles.length === 0) {
          return {};
        }

        const roleIds = roles.map((r) => r.id);
        const permissions = await fetchRolePermissions(roleIds, moduleCode, supabase);

        if (permissions.length === 0) {
          return {};
        }

        const actionMap: { [actionCode: string]: Permission[] } = {};
        for (const perm of permissions) {
          if (!perm.action) continue;
          const actionCode = perm.action.code;
          if (!actionMap[actionCode]) {
            actionMap[actionCode] = [];
          }
          actionMap[actionCode].push(perm);
        }

        const resolved: PermissionsByAction = {};

        for (const [actionCode, perms] of Object.entries(actionMap)) {
          let highestScope: Scope | null = null;
          const fieldsSet = new Set<string>();

          for (const perm of perms) {
            if (!perm.scope) continue;

            if (!highestScope || perm.scope.rank > highestScope.rank) {
              highestScope = perm.scope;
            }

            if (perm.fields) {
              perm.fields.forEach((field) => fieldsSet.add(field));
            }
          }

          if (highestScope) {
            resolved[actionCode] = {
              scope: highestScope,
              fields: Array.from(fieldsSet),
            };
          }
        }

        return resolved;
      },
      undefined,
      tags
    );
  } catch (error) {
    console.error('Error resolving user permissions:', error);
    return {};
  }
}

export async function checkPermission(
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  userContext?: UserContext,
  supabase?: SupabaseClient,
  preloadedRoles?: Role[]
): Promise<PermissionCheckResult> {
  try {
    const roles = preloadedRoles || await fetchUserRoles(userId, supabase);
    const isSuperAdmin = roles.some(role => role.code === 'SUPERADMIN');

    if (isSuperAdmin) {
      const allScope = await fetchScopeByCode('all', supabase);
      return {
        allowed: true,
        scope: allScope || { code: 'all', display_name: 'All', description: 'Access to all resources', rank: 1000, is_active: true, id: '', created_at: '' },
        fields: ['*'],
        reason: 'Superadmin has full access',
      };
    }

    const permissions = await resolveUserPermissions(userId, moduleCode, userContext, supabase, roles);

    if (!permissions[actionCode]) {
      const noneScope = await fetchScopeByCode('none', supabase);
      return {
        allowed: false,
        scope: noneScope,
        fields: [],
        reason: `No permission found for action '${actionCode}' on module '${moduleCode}'`,
      };
    }

    const permissionData = permissions[actionCode];

    if (permissionData.scope.code === 'none') {
      return {
        allowed: false,
        scope: permissionData.scope,
        fields: [],
        reason: 'Permission explicitly denied with scope "none"',
      };
    }

    return {
      allowed: true,
      scope: permissionData.scope,
      fields: permissionData.fields,
      reason: 'Permission granted',
    };
  } catch (error) {
    console.error('Error checking permission:', error);
    const noneScope = await fetchScopeByCode('none', supabase);
    return {
      allowed: false,
      scope: noneScope,
      fields: [],
      reason: 'Error occurred while checking permission',
    };
  }
}

export async function getAllowedFields(
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  userContext?: UserContext,
  supabase?: SupabaseClient,
  preloadedRoles?: Role[]
): Promise<string[]> {
  try {
    const roles = preloadedRoles || await fetchUserRoles(userId, supabase);
    const isSuperAdmin = roles.some(role => role.code === 'SUPERADMIN');

    if (isSuperAdmin) {
      return ['*'];
    }

    const permissions = await resolveUserPermissions(userId, moduleCode, userContext, supabase, roles);

    if (!permissions[actionCode]) {
      return [];
    }

    return permissions[actionCode].fields;
  } catch (error) {
    console.error('Error getting allowed fields:', error);
    return [];
  }
}

export async function getEffectiveScope(
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  userContext?: UserContext,
  supabase?: SupabaseClient,
  preloadedRoles?: Role[]
): Promise<Scope | null> {
  try {
    const roles = preloadedRoles || await fetchUserRoles(userId, supabase);
    const isSuperAdmin = roles.some(role => role.code === 'SUPERADMIN');

    if (isSuperAdmin) {
      const allScope = await fetchScopeByCode('all', supabase);
      return allScope || { code: 'all', display_name: 'All', description: 'Access to all resources', rank: 1000, is_active: true, id: '', created_at: '' };
    }

    const permissions = await resolveUserPermissions(userId, moduleCode, userContext, supabase, roles);

    if (!permissions[actionCode]) {
      return await fetchScopeByCode('none', supabase);
    }

    return permissions[actionCode].scope;
  } catch (error) {
    console.error('Error getting effective scope:', error);
    return await fetchScopeByCode('none', supabase);
  }
}

export async function canAccessResource(
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  resource: {
    owner_id?: string;
    created_by?: string;
    student_id?: string;
    class_id?: string;
    section_id?: string;
    subject_id?: string;
    department_id?: string;
    branch_id?: string;
    building_id?: string;
    grade_id?: string;
    medium_id?: string;
  },
  userContext?: UserContext,
  supabase?: SupabaseClient
): Promise<boolean> {
  try {
    const permissionCheck = await checkPermission(userId, moduleCode, actionCode, userContext, supabase);

    if (!permissionCheck.allowed) {
      return false;
    }

    const scope = permissionCheck.scope;
    if (!scope) return false;

    if (scope.code === 'all') {
      return true;
    }

    const context = userContext || (await buildUserContext(userId));

    switch (scope.code) {
      case 'none':
        return false;

      case 'own':
        return (
          resource.owner_id === userId ||
          resource.created_by === userId
        );

      case 'child':
        return !!(
          resource.student_id &&
          context.children &&
          context.children.includes(resource.student_id)
        );

      case 'student':
        return !!(
          resource.student_id &&
          context.mentees &&
          context.mentees.includes(resource.student_id)
        );

      case 'class_section':
        return !!(
          resource.class_id &&
          resource.section_id &&
          context.assigned_class_sections &&
          context.assigned_class_sections.some(
            (cs) =>
              cs.class_id === resource.class_id &&
              cs.section_id === resource.section_id
          )
        );

      case 'class':
        return !!(
          resource.class_id &&
          context.assigned_classes &&
          context.assigned_classes.includes(resource.class_id)
        );

      case 'class_subject':
        return !!(
          resource.class_id &&
          resource.subject_id &&
          context.assigned_classes &&
          context.assigned_subjects &&
          context.assigned_classes.includes(resource.class_id) &&
          context.assigned_subjects.includes(resource.subject_id)
        );

      case 'section':
        return !!(
          resource.section_id &&
          context.assigned_sections &&
          context.assigned_sections.includes(resource.section_id)
        );

      case 'subject':
        return !!(
          resource.subject_id &&
          context.assigned_subjects &&
          context.assigned_subjects.includes(resource.subject_id)
        );

      case 'grade':
        return resource.grade_id === context.grade_id;

      case 'medium':
        return resource.medium_id === context.medium_id;

      case 'building':
        return resource.building_id === context.building_id;

      case 'department':
        return resource.department_id === context.department_id;

      case 'branch':
        return resource.branch_id === context.branch_id;

      default:
        return false;
    }
  } catch (error) {
    console.error('Error checking resource access:', error);
    return false;
  }
}

export function compareScopesByRank(scope1: Scope, scope2: Scope): number {
  return scope1.rank - scope2.rank;
}

export async function getUserModulePermissions(
  userId: string,
  moduleCode: ModuleCode
): Promise<PermissionsByAction> {
  return resolveUserPermissions(userId, moduleCode);
}

export async function checkModuleAccess(
  userId: string,
  moduleCodes?: ModuleCode[],
  supabase?: SupabaseClient,
  preloadedRoles?: Role[]
): Promise<Record<ModuleCode, boolean>> {
  try {
    const roles = preloadedRoles || await fetchUserRoles(userId, supabase);
    const isSuperAdmin = roles.some(role => role.code === 'SUPERADMIN');

    if (isSuperAdmin) {
      const allModules = moduleCodes || ['STUDENTS', 'TEACHERS', 'PARENTS', 'STAFF', 'CLASSES', 'SECTIONS', 'SUBJECTS', 'EXAMS', 'ASSIGNMENTS', 'ATTENDANCE', 'TIMETABLE', 'FEES', 'LIBRARY', 'TRANSPORT', 'NOTIFICATIONS', 'REPORTS', 'SETTINGS', 'USERS', 'ROLES', 'PERMISSIONS'];
      const accessMap: Record<ModuleCode, boolean> = {} as Record<ModuleCode, boolean>;
      allModules.forEach(moduleCode => {
        accessMap[moduleCode as ModuleCode] = true;
      });
      return accessMap;
    }

    const cacheKey = permissionCache.generateKey(
      'module-access',
      userId,
      moduleCodes?.join(',') || 'all'
    );
    const tags = [`user:${userId}`, 'module-access'];

    return await getCachedPermissions(
      cacheKey,
      async () => {
        return await fetchUserModuleAccess(userId, moduleCodes, supabase);
      },
      undefined,
      tags
    );
  } catch (error) {
    console.error('Error checking module access:', error);
    return {} as Record<ModuleCode, boolean>;
  }
}
