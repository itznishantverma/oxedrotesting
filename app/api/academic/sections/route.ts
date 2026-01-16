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
      'STUDENTS',
      'view',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('class_id');

    let query = supabase
      .from('academic_sections')
      .select(`
        *,
        academic_classes (
          id,
          class_name,
          class_code,
          display_order
        )
      `)
      .order('section_code', { ascending: true });

    if (classId) {
      query = query.eq('class_id', classId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching academic sections:', error);
      return NextResponse.json(
        { error: 'Failed to fetch academic sections' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in GET /api/academic/sections:', error);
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
      'STUDENTS',
      'create',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { class_id, section_name, section_code, max_capacity, is_active } = body;

    if (!class_id || !section_name || !section_code) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('academic_sections')
      .insert({
        class_id,
        section_name,
        section_code,
        max_capacity: max_capacity ?? 40,
        is_active: is_active ?? true,
      } as any)
      .select(`
        *,
        academic_classes (
          id,
          class_name,
          class_code,
          display_order
        )
      `)
      .single();

    if (error) {
      console.error('Error creating academic section:', error);
      return NextResponse.json(
        { error: 'Failed to create academic section' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/academic/sections:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
