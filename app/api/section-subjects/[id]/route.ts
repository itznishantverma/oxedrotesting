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
      .from('section_subjects')
      .select(`
        *,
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
      console.error('Error fetching section subject:', error);
      return NextResponse.json(
        { error: 'Failed to fetch section subject' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Section subject not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in GET /api/section-subjects/[id]:', error);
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
    const { periods_per_week, is_mandatory, is_active } = body;

    const updateData: Record<string, any> = {};

    if (periods_per_week !== undefined) {
      if (periods_per_week < 1 || periods_per_week > 20) {
        return NextResponse.json(
          { error: 'periods_per_week must be between 1 and 20' },
          { status: 400 }
        );
      }
      updateData.periods_per_week = periods_per_week;
    }

    if (is_mandatory !== undefined) {
      updateData.is_mandatory = is_mandatory;
    }

    if (is_active !== undefined) {
      updateData.is_active = is_active;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('section_subjects')
      .update(updateData)
      .eq('id', params.id)
      .select(`
        *,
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
          year_name
        )
      `)
      .single();

    if (error) {
      console.error('Error updating section subject:', error);
      return NextResponse.json(
        { error: 'Failed to update section subject' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in PATCH /api/section-subjects/[id]:', error);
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

    const { data: existingEntry } = await (supabase as any)
      .from('section_subjects')
      .select('id, section_id, subject_id, academic_year_id')
      .eq('id', params.id)
      .maybeSingle();

    if (!existingEntry) {
      return NextResponse.json(
        { error: 'Section subject not found' },
        { status: 404 }
      );
    }

    const { data: hasTeacher } = await (supabase as any)
      .from('subject_teachers')
      .select('id')
      .eq('section_id', existingEntry.section_id)
      .eq('subject_id', existingEntry.subject_id)
      .eq('academic_year_id', existingEntry.academic_year_id)
      .eq('is_active', true)
      .maybeSingle();

    if (hasTeacher) {
      return NextResponse.json(
        { error: 'Cannot delete: A teacher is assigned to this subject in this section. Remove the teacher assignment first.' },
        { status: 400 }
      );
    }

    const { error } = await (supabase as any)
      .from('section_subjects')
      .delete()
      .eq('id', params.id);

    if (error) {
      console.error('Error deleting section subject:', error);
      return NextResponse.json(
        { error: 'Failed to delete section subject' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in DELETE /api/section-subjects/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
