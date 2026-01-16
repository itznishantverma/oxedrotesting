import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get('teacher_id');
    const subjectId = searchParams.get('subject_id');
    const sectionId = searchParams.get('section_id');
    const academicYearId = searchParams.get('academic_year_id');
    const activeOnly = searchParams.get('active_only') !== 'false';

    let query = (supabase as any)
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
      `);

    if (teacherId) {
      query = query.eq('teacher_id', teacherId);
    }

    if (subjectId) {
      query = query.eq('subject_id', subjectId);
    }

    if (sectionId) {
      query = query.eq('section_id', sectionId);
    }

    if (academicYearId) {
      query = query.eq('academic_year_id', academicYearId);
    }

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query.order('assigned_date', { ascending: false });

    if (error) {
      console.error('Error fetching subject teachers:', error);
      return NextResponse.json(
        { error: 'Failed to fetch subject teachers' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in GET /api/subject-teachers:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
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
    const { teacher_id, subject_id, section_id, academic_year_id, periods_per_week } = body;

    if (!teacher_id || !subject_id || !section_id || !academic_year_id) {
      return NextResponse.json(
        { error: 'teacher_id, subject_id, section_id, and academic_year_id are required' },
        { status: 400 }
      );
    }

    const { data: existingAssignment } = await (supabase as any)
      .from('subject_teachers')
      .select('id')
      .eq('teacher_id', teacher_id)
      .eq('subject_id', subject_id)
      .eq('section_id', section_id)
      .eq('academic_year_id', academic_year_id)
      .eq('is_active', true)
      .maybeSingle();

    if (existingAssignment) {
      return NextResponse.json(
        { error: 'Teacher is already assigned to this subject for this section in this academic year' },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('subject_teachers')
      .insert({
        teacher_id,
        subject_id,
        section_id,
        academic_year_id,
        periods_per_week: periods_per_week ?? null,
        assigned_date: new Date().toISOString().split('T')[0],
        is_active: true,
        created_by: user.id,
      })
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
      console.error('Error creating subject teacher assignment:', error);
      return NextResponse.json(
        { error: 'Failed to create subject teacher assignment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/subject-teachers:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
