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

    if (!sectionId || !academicYearId) {
      return NextResponse.json(
        { error: 'section_id and academic_year_id are required' },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase as any).rpc(
      'get_section_available_subjects',
      {
        p_section_id: sectionId,
        p_academic_year_id: academicYearId,
      }
    );

    if (error) {
      console.error('Error fetching available subjects:', error);
      return NextResponse.json(
        { error: 'Failed to fetch available subjects' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: data || [] });
  } catch (error) {
    console.error('Error in GET /api/section-subjects/available:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
