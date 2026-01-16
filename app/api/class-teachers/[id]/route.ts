import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
      'TEACHERS',
      'view',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { data, error } = await (supabase as any)
      .from('class_teachers')
      .select(`
        *,
        teachers (
          id,
          first_name,
          middle_name,
          last_name,
          employee_id,
          designation
        ),
        academic_sections (
          id,
          section_name,
          academic_classes (
            id,
            class_name
          )
        ),
        academic_years (
          id,
          year_name,
          is_current
        )
      `)
      .eq('id', params.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching class teacher:', error);
      return NextResponse.json(
        { error: 'Failed to fetch class teacher assignment' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Class teacher assignment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in GET /api/class-teachers/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
      'TEACHERS',
      'update',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const allowedFields = ['is_primary', 'end_date', 'is_active'];

    const updateData: Record<string, any> = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('class_teachers')
      .update(updateData)
      .eq('id', params.id)
      .select(`
        *,
        teachers (
          id,
          first_name,
          middle_name,
          last_name,
          employee_id
        ),
        academic_sections (
          id,
          section_name,
          academic_classes (
            id,
            class_name
          )
        ),
        academic_years (
          id,
          year_name
        )
      `)
      .single();

    if (error) {
      console.error('Error updating class teacher:', error);
      if (error.message?.includes('maximum number of class teacher assignments')) {
        return NextResponse.json(
          { error: 'Teacher has reached maximum number of class teacher assignments' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to update class teacher assignment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in PATCH /api/class-teachers/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await checkPermission(
      user.id,
      'TEACHERS',
      'delete',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { error } = await (supabase as any)
      .from('class_teachers')
      .update({
        is_active: false,
        end_date: new Date().toISOString().split('T')[0],
      })
      .eq('id', params.id);

    if (error) {
      console.error('Error deleting class teacher:', error);
      return NextResponse.json(
        { error: 'Failed to delete class teacher assignment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in DELETE /api/class-teachers/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
