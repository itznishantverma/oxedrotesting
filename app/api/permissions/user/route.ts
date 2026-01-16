import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { fetchUserRoles, fetchModules } from '@/lib/permissions/db';
import { resolveUserPermissions } from '@/lib/permissions/resolver';
import type { ModuleCode } from '@/lib/permissions/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    const userId = user.id;

    const roles = await fetchUserRoles(userId, supabase);
    const modules = await fetchModules(supabase);

    const permissions: Record<string, any> = {};

    for (const mod of modules) {
      const modulePermissions = await resolveUserPermissions(
        userId,
        mod.code as ModuleCode,
        undefined,
        supabase
      );
      permissions[mod.code] = modulePermissions;
    }

    return NextResponse.json({
      user_id: userId,
      roles: roles.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
      })),
      permissions,
    });
  } catch (error) {
    console.error('Error fetching user permissions:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
