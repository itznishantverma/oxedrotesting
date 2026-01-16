import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkUserHasRole } from '@/lib/permissions/db';
import { logPermissionAudit } from '@/lib/permissions/audit';
import { permissionCache } from '@/lib/permissions/cache';
import { z } from 'zod';

const createPermissionSchema = z.object({
  role_id: z.string().uuid(),
  module_id: z.string().uuid(),
  scope_id: z.string().uuid(),
  action_id: z.string().uuid(),
  fields: z.array(z.string()),
});

const updatePermissionSchema = z.object({
  id: z.string().uuid(),
  scope_id: z.string().uuid().optional(),
  fields: z.array(z.string()).optional(),
});

async function checkAdminAccess(userId: string): Promise<boolean> {
  const isSuperAdmin = await checkUserHasRole(userId, 'SUPERADMIN');
  const isAdmin = await checkUserHasRole(userId, 'ADMIN');
  return isSuperAdmin || isAdmin;
}

export async function GET(request: NextRequest) {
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

    const hasAccess = await checkAdminAccess(user.id);
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden', code: 'ACCESS_DENIED' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const roleId = searchParams.get('role_id');
    const moduleId = searchParams.get('module_id');

    let query = supabase.from('permissions').select(`
      id,
      role_id,
      module_id,
      scope_id,
      action_id,
      fields,
      created_at,
      updated_at,
      role:role_id (id, code, name),
      module:module_id (id, code, display_name),
      scope:scope_id (id, code, display_name, rank),
      action:action_id (id, code, display_name)
    `);

    if (roleId) query = query.eq('role_id', roleId);
    if (moduleId) query = query.eq('module_id', moduleId);

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ permissions: data });
  } catch (error) {
    console.error('Error fetching permissions:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const hasAccess = await checkAdminAccess(user.id);
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden', code: 'ACCESS_DENIED' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validation = createPermissionSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: 'Invalid request',
          code: 'VALIDATION_ERROR',
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('permissions')
      .insert(validation.data)
      .select()
      .single();

    if (error) throw error;

    await logPermissionAudit(
      user.id,
      'create',
      'permission',
      (data as any)?.id,
      null,
      validation.data,
      request.headers.get('x-forwarded-for'),
      request.headers.get('user-agent')
    );

    permissionCache.invalidateRoleCache(validation.data.role_id);

    return NextResponse.json({ permission: data }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating permission:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Permission already exists', code: 'DUPLICATE_PERMISSION' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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

    const hasAccess = await checkAdminAccess(user.id);
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden', code: 'ACCESS_DENIED' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validation = updatePermissionSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: 'Invalid request',
          code: 'VALIDATION_ERROR',
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    const { id, ...updateData } = validation.data;

    const { data: oldData } = await supabase
      .from('permissions')
      .select('*')
      .eq('id', id)
      .single();

    const { data, error } = await (supabase as any)
      .from('permissions')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: 'Permission not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    await logPermissionAudit(
      user.id,
      'update',
      'permission',
      id,
      oldData,
      updateData,
      request.headers.get('x-forwarded-for'),
      request.headers.get('user-agent')
    );

    permissionCache.invalidateRoleCache((data as any).role_id);

    return NextResponse.json({ permission: data });
  } catch (error) {
    console.error('Error updating permission:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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

    const hasAccess = await checkAdminAccess(user.id);
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden', code: 'ACCESS_DENIED' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Permission ID required', code: 'MISSING_ID' },
        { status: 400 }
      );
    }

    const { data: oldData } = await supabase
      .from('permissions')
      .select('*')
      .eq('id', id)
      .single();

    const { error } = await supabase.from('permissions').delete().eq('id', id);

    if (error) throw error;

    await logPermissionAudit(
      user.id,
      'delete',
      'permission',
      id,
      oldData,
      null,
      request.headers.get('x-forwarded-for'),
      request.headers.get('user-agent')
    );

    if (oldData) {
      permissionCache.invalidateRoleCache((oldData as any).role_id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting permission:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
