import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

export async function PUT(request: NextRequest) {
  try {
    const supabase = createClient();
    const body = await request.json();

    const { student_id, parent_id } = body;

    if (!student_id || !parent_id) {
      return NextResponse.json(
        { error: 'student_id and parent_id are required' },
        { status: 400 }
      );
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permission = await checkPermission(user.id, 'STUDENTS', 'update');
    if (!permission.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { data: link } = await supabase
      .from('student_parents')
      .select('id')
      .eq('student_id', student_id)
      .eq('parent_id', parent_id)
      .maybeSingle();

    if (!link) {
      return NextResponse.json(
        { error: 'Student-parent relationship not found' },
        { status: 404 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('student_parents')
      .update({ is_primary_contact: true })
      .eq('student_id', student_id)
      .eq('parent_id', parent_id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
      message: 'Primary contact updated successfully',
    });
  } catch (error: any) {
    console.error('Error setting primary contact:', error);
    return NextResponse.json(
      { error: 'Failed to set primary contact' },
      { status: 500 }
    );
  }
}
