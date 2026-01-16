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
      .from('subject_teachers')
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
        subjects (
          id,
          subject_code,
          subject_name,
          subject_type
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
      console.error('Error fetching subject teacher:', error);
      return NextResponse.json(
        { error: 'Failed to fetch subject teacher assignment' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Subject teacher assignment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in GET /api/subject-teachers/[id]:', error);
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
    const allowedFields = ['periods_per_week', 'is_active'];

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
      .from('subject_teachers')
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
        subjects (
          id,
          subject_code,
          subject_name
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
      console.error('Error updating subject teacher:', error);
      return NextResponse.json(
        { error: 'Failed to update subject teacher assignment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in PATCH /api/subject-teachers/[id]:', error);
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
      .from('subject_teachers')
      .update({ is_active: false })
      .eq('id', params.id);

    if (error) {
      console.error('Error deleting subject teacher:', error);
      return NextResponse.json(
        { error: 'Failed to delete subject teacher assignment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in DELETE /api/subject-teachers/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
