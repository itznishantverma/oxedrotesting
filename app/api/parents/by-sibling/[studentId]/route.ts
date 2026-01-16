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
        parent_id,
        relationship,
        is_primary_contact,
        parents(
          *,
          user:fk_parents_user_id(
            unique_id,
            status,
            role:roles(name, description)
          )
        )
      `)
      .eq('student_id', studentId);

    if (error) throw error;

    const parents = data?.map((sp: any) => ({
      ...sp.parents,
      relationship: sp.relationship,
      is_primary_contact: sp.is_primary_contact,
    }));

    return NextResponse.json({ data: parents || [] });
  } catch (error: any) {
    console.error('Error fetching parents by sibling:', error);
    return NextResponse.json(
      { error: 'Failed to fetch parents' },
      { status: 500 }
    );
  }
}
