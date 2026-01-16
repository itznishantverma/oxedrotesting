import { createClient } from '../supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getCachedUserRoles, getCachedTeacherId, getCachedPermissions, permissionCache } from './cache';
import type {
  Scope,
  Action,
  Module,
  ModuleTable,
  Role,
  UserRole,
  Permission,
  ScopeCode,
  ActionCode,
  ModuleCode,
} from './types';

export async function fetchScopes(): Promise<Scope[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('scopes')
      .select('*')
      .eq('is_active', true)
      .order('rank', { ascending: true });

    if (error) throw error;
    return (data as Scope[]) || [];
  } catch (error) {
    return [];
  }
}

export async function fetchScopeByCode(code: ScopeCode, supabase?: SupabaseClient): Promise<Scope | null> {
  try {
    const client = supabase || createClient();
    const { data, error } = await client
      .from('scopes')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;
    return data as Scope | null;
  } catch (error) {
    return null;
  }
}

export async function fetchScopeById(id: string): Promise<Scope | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('scopes')
      .select('*')
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;
    return data as Scope | null;
  } catch (error) {
    return null;
  }
}

export async function fetchActions(): Promise<Action[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('actions')
      .select('*')
      .eq('is_active', true)
      .order('code', { ascending: true });

    if (error) throw error;
    return (data as Action[]) || [];
  } catch (error) {
    return [];
  }
}

export async function fetchActionByCode(code: ActionCode, supabase?: SupabaseClient): Promise<Action | null> {
  try {
    const client = supabase || createClient();
    const { data, error } = await client
      .from('actions')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;
    return data as Action | null;
  } catch (error) {
    return null;
  }
}

export async function fetchModules(supabase?: SupabaseClient): Promise<Module[]> {
  try {
    const client = supabase || createClient();
    const { data, error } = await client
      .from('modules')
      .select('*')
      .eq('is_active', true)
      .order('display_name', { ascending: true });

    if (error) throw error;
    return (data as Module[]) || [];
  } catch (error) {
    return [];
  }
}

export async function fetchModuleByCode(code: ModuleCode, supabase?: SupabaseClient): Promise<Module | null> {
  try {
    const client = supabase || createClient();
    const { data, error} = await client
      .from('modules')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;
    return data as Module | null;
  } catch (error) {
    return null;
  }
}

export async function fetchModuleTables(moduleId: string): Promise<ModuleTable[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('module_tables')
      .select('*')
      .eq('module_id', moduleId);

    if (error) throw error;
    return (data as ModuleTable[]) || [];
  } catch (error) {
    return [];
  }
}

export async function fetchUserRoles(userId: string, supabase?: SupabaseClient): Promise<Role[]> {
  return getCachedUserRoles(userId, async () => {
    try {
      const client = supabase || createClient();

      const [userResult, userRolesResult] = await Promise.all([
        client
          .from('users')
          .select('role_id, primary_role:roles!users_role_id_fkey(*)')
          .eq('id', userId)
          .maybeSingle(),
        client
          .from('user_roles')
          .select('role:roles(*)')
          .eq('user_id', userId)
      ]);

      const roles: Role[] = [];
      const seenIds = new Set<string>();

      if (!userResult.error && userResult.data) {
        const primaryRole = (userResult.data as any).primary_role;
        if (primaryRole) {
          roles.push(primaryRole as Role);
          seenIds.add(primaryRole.id);
        }
      }

      if (!userRolesResult.error && userRolesResult.data) {
        for (const ur of userRolesResult.data as any[]) {
          if (ur.role && !seenIds.has(ur.role.id)) {
            roles.push(ur.role as Role);
            seenIds.add(ur.role.id);
          }
        }
      }

      return roles;
    } catch (error) {
      return [];
    }
  });
}

export async function fetchRolePermissions(
  roleIds: string[],
  moduleCode?: ModuleCode,
  supabase?: SupabaseClient
): Promise<Permission[]> {
  try {
    const client = supabase || createClient();

    let query = client
      .from('permissions')
      .select(`
        id,
        role_id,
        module_id,
        scope_id,
        action_id,
        fields,
        created_at,
        updated_at,
        role:roles!permissions_role_id_fkey (
          id,
          code,
          name,
          description,
          created_at
        ),
        module:modules!permissions_module_id_fkey (
          id,
          code,
          display_name,
          description,
          is_active,
          created_at
        ),
        scope:scopes!permissions_scope_id_fkey (
          id,
          code,
          display_name,
          description,
          rank,
          is_active,
          created_at
        ),
        action:actions!permissions_action_id_fkey (
          id,
          code,
          display_name,
          description,
          is_active,
          created_at
        )
      `)
      .in('role_id', roleIds);

    if (moduleCode) {
      const mod = await fetchModuleByCode(moduleCode, client);
      if (mod) {
        query = query.eq('module_id', mod.id);
      } else {
        return [];
      }
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }
    return (data as any) || [];
  } catch (error) {
    return [];
  }
}

export async function fetchAllRoles(): Promise<Role[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return (data as Role[]) || [];
  } catch (error) {
    return [];
  }
}

export async function fetchRoleByCode(code: string): Promise<Role | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (error) throw error;
    return data as Role | null;
  } catch (error) {
    return null;
  }
}

export async function checkUserHasRole(userId: string, roleCode: string, supabase?: SupabaseClient): Promise<boolean> {
  try {
    const roles = await fetchUserRoles(userId, supabase);
    return roles.some(role => role.code === roleCode);
  } catch (error) {
    return false;
  }
}

export async function isSuperAdmin(userId: string, supabase?: SupabaseClient): Promise<boolean> {
  return checkUserHasRole(userId, 'SUPERADMIN', supabase);
}

export async function fetchTeacherId(userId: string, supabase?: SupabaseClient): Promise<string | null> {
  return getCachedTeacherId(userId, async () => {
    try {
      const client = supabase || createClient();
      const { data, error } = await client
        .from('teachers')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      if (error || !data) return null;
      return (data as any).id;
    } catch (error) {
      return null;
    }
  });
}

export async function fetchParentId(userId: string, supabase?: SupabaseClient): Promise<string | null> {
  const cacheKey = permissionCache.generateKey('parent-id', userId);
  return getCachedPermissions(cacheKey, async () => {
    try {
      const client = supabase || createClient();
      const { data, error } = await client
        .from('parents')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      if (error || !data) return null;
      return (data as any).id;
    } catch (error) {
      return null;
    }
  }, undefined, [`user:${userId}`]);
}

export async function fetchUserModuleAccess(
  userId: string,
  moduleCodes?: ModuleCode[],
  supabase?: SupabaseClient
): Promise<Record<ModuleCode, boolean>> {
  try {
    const client = supabase || createClient();
    const roles = await fetchUserRoles(userId, client);

    if (roles.length === 0) {
      return {} as Record<ModuleCode, boolean>;
    }

    const roleIds = roles.map(r => r.id);

    const modules = await fetchModules(client);
    const targetModules = moduleCodes
      ? modules.filter(m => moduleCodes.includes(m.code as ModuleCode))
      : modules;

    const moduleIds = targetModules.map(m => m.id);

    const { data: permissions, error } = await client
      .from('permissions')
      .select('module_id, scope:scope_id(code)')
      .in('role_id', roleIds)
      .in('module_id', moduleIds);

    if (error) throw error;

    const accessMap: Record<ModuleCode, boolean> = {} as Record<ModuleCode, boolean>;

    targetModules.forEach(module => {
      const hasPermission = permissions?.some((p: any) => {
        return p.module_id === module.id && p.scope?.code !== 'none';
      });
      accessMap[module.code as ModuleCode] = hasPermission || false;
    });

    return accessMap;
  } catch (error) {
    return {} as Record<ModuleCode, boolean>;
  }
}
