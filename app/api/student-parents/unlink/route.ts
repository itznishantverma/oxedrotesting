import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

export async function DELETE(request: NextRequest) {
  try {
    const supabase = createClient();
    const searchParams = request.nextUrl.searchParams;

    const student_id = searchParams.get('student_id');
    const parent_id = searchParams.get('parent_id');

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

    const { data: allLinks } = await supabase
      .from('student_parents')
      .select('id')
      .eq('student_id', student_id);

    if (allLinks && allLinks.length <= 1) {
      return NextResponse.json(
        { error: 'Cannot remove the last parent from a student' },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('student_parents')
      .delete()
      .eq('student_id', student_id)
      .eq('parent_id', parent_id);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Parent unlinked from student successfully',
    });
  } catch (error: any) {
    console.error('Error unlinking parent from student:', error);
    return NextResponse.json(
      { error: 'Failed to unlink parent from student' },
      { status: 500 }
    );
  }
}
