import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { UpdateParentInput } from '@/lib/types/parents';
import { checkPermission } from '@/lib/permissions/resolver';
import { canAccessParent } from '@/lib/permissions/scope-filter-utils';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { id } = params;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await checkPermission(
      user.id,
      'STUDENTS',
      'view',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const hasAccess = await canAccessParent(
      user.id,
      id,
      permissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied to this parent' },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from('parents')
      .select(`
        *,
        user:fk_parents_user_id(
          unique_id,
          status,
          role:roles(name, description)
        ),
        student_parents(
          id,
          student_id,
          relationship,
          is_primary_contact,
          students(
            id,
            first_name,
            last_name,
            photo_url,
            date_of_birth
          )
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    if (!data) {
      return NextResponse.json({ error: 'Parent not found' }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error('Error fetching parent:', error);
    return NextResponse.json(
      { error: 'Failed to fetch parent' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { id } = params;
    const body: UpdateParentInput = await request.json();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await checkPermission(
      user.id,
      'STUDENTS',
      'update',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const hasAccess = await canAccessParent(
      user.id,
      id,
      permissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied to this parent' },
        { status: 403 }
      );
    }

    const { id: _, ...updateData } = body;

    const { data, error } = await (supabase as any)
      .from('parents')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
      message: 'Parent updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating parent:', error);
    return NextResponse.json(
      { error: 'Failed to update parent' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { id } = params;

    const { data: { user } } = await supabase.auth.getUser();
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

    const hasAccess = await canAccessParent(
      user.id,
      id,
      permissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied to this parent' },
        { status: 403 }
      );
    }

    const { data: linkedStudents } = await supabase
      .from('student_parents')
      .select('id')
      .eq('parent_id', id);

    if (linkedStudents && linkedStudents.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete parent with linked students. Please remove all student links first.' },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('parents')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Parent deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting parent:', error);
    return NextResponse.json(
      { error: 'Failed to delete parent' },
      { status: 500 }
    );
  }
}
