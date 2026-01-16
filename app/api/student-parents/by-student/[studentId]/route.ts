import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

export async function GET(
  request: NextRequest,
  { params }: { params: { studentId: string } }
) {
  try {
    const supabase = createClient();
    const { studentId } = params;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permission = await checkPermission(user.id, 'STUDENTS', 'view');
    if (!permission.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { data, error } = await supabase
      .from('student_parents')
      .select(`
        *,
        parent:parents(
          *,
          user:fk_parents_user_id(
            unique_id,
            status,
            role:roles(name, description)
          )
        )
      `)
      .eq('student_id', studentId)
      .order('is_primary_contact', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ data: data || [] });
  } catch (error: any) {
    console.error('Error fetching student parents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch student parents' },
      { status: 500 }
    );
  }
}
