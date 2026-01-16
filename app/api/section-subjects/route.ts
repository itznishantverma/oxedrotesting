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
    const sectionId = searchParams.get('section_id');
    const academicYearId = searchParams.get('academic_year_id');
    const subjectId = searchParams.get('subject_id');
    const activeOnly = searchParams.get('active_only') !== 'false';

    let query = (supabase as any)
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
          section_code,
          academic_classes (
            id,
            class_name,
            class_code,
            display_order
          )
        ),
        academic_years (
          id,
          year_name,
          is_current
        )
      `);

    if (sectionId) {
      query = query.eq('section_id', sectionId);
    }

    if (academicYearId) {
      query = query.eq('academic_year_id', academicYearId);
    }

    if (subjectId) {
      query = query.eq('subject_id', subjectId);
    }

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching section subjects:', error);
      return NextResponse.json(
        { error: 'Failed to fetch section subjects' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in GET /api/section-subjects:', error);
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
      'create',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { section_id, subject_id, academic_year_id, periods_per_week, is_mandatory } = body;

    if (!section_id || !subject_id || !academic_year_id) {
      return NextResponse.json(
        { error: 'section_id, subject_id, and academic_year_id are required' },
        { status: 400 }
      );
    }

    const { data: existingEntry } = await (supabase as any)
      .from('section_subjects')
      .select('id')
      .eq('section_id', section_id)
      .eq('subject_id', subject_id)
      .eq('academic_year_id', academic_year_id)
      .maybeSingle();

    if (existingEntry) {
      return NextResponse.json(
        { error: 'This subject is already configured for this section in this academic year' },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('section_subjects')
      .insert({
        section_id,
        subject_id,
        academic_year_id,
        periods_per_week: periods_per_week ?? 4,
        is_mandatory: is_mandatory ?? true,
        is_active: true,
        created_by: user.id,
      })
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
      console.error('Error creating section subject:', error);
      return NextResponse.json(
        { error: 'Failed to create section subject configuration' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/section-subjects:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
