import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import { canAccessAllStudents } from '@/lib/permissions/scope-filter-utils';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await checkPermission(
      user.id,
      'STUDENTS',
      'delete',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'Missing or invalid student IDs' },
        { status: 400 }
      );
    }

    const { canAccess, deniedIds } = await canAccessAllStudents(
      user.id,
      ids,
      permissionCheck.scope,
      supabase
    );

    if (!canAccess) {
      return NextResponse.json(
        {
          error: 'Access denied to some students',
          details: {
            deniedCount: deniedIds.length,
            reason: 'You do not have permission to delete these students'
          }
        },
        { status: 403 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('students')
      .update({
        deleted_at: new Date().toISOString(),
        deleted_by: user.id,
        is_active: false,
      })
      .in('id', ids)
      .is('deleted_at', null)
      .select('id');

    if (error) {
      console.error('Error soft deleting students:', error);
      return NextResponse.json(
        { error: 'Failed to delete students' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      deleted: data?.length || 0
    });
  } catch (error) {
    console.error('Error in POST /api/students/delete:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
