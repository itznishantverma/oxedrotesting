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

    const searchParams = request.nextUrl.searchParams;

    const query = searchParams.get('q') || '';
    const email = searchParams.get('email');
    const phone = searchParams.get('phone');
    const uniqueId = searchParams.get('unique_id');

    if (!query && !email && !phone && !uniqueId) {
      return NextResponse.json({ data: [] });
    }

    let dbQuery = supabase
      .from('parents')
      .select(`
        *,
        user:fk_parents_user_id(
          unique_id,
          status,
          role:roles(name, description)
        ),
        student_parents(
          id,
          student_id,
          relationship,
          is_primary_contact
        )
      `);

    if (uniqueId) {
      dbQuery = dbQuery.eq('user.unique_id', uniqueId);
    } else if (email) {
      dbQuery = dbQuery.eq('personal_email', email);
    } else if (phone) {
      dbQuery = dbQuery.eq('phone_primary', phone);
    } else if (query) {
      dbQuery = dbQuery.or(
        `first_name.ilike.%${query}%,last_name.ilike.%${query}%,personal_email.ilike.%${query}%,office_email.ilike.%${query}%,phone_primary.ilike.%${query}%,phone_alternate.ilike.%${query}%`
      );
    }

    dbQuery = dbQuery.limit(20);

    const { data, error } = await dbQuery;

    if (error) throw error;

    const results = data?.map((parent: any) => ({
      ...parent,
      linked_students_count: parent.student_parents?.length || 0,
    }));

    return NextResponse.json({ data: results || [] });
  } catch (error: any) {
    console.error('Error searching parents:', error);
    return NextResponse.json(
      { error: 'Failed to search parents' },
      { status: 500 }
    );
  }
}
