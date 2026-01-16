import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import { buildUserContext } from '@/lib/permissions';
import {
  prepareScopeFilter,
  getAccessibleTeacherIds,
  applyTeacherIdFilter,
  sanitizeSearchInput,
} from '@/lib/permissions/scope-filter-utils';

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

    const { shouldFilter, userContext } = await prepareScopeFilter(
      user.id,
      permissionCheck.scope,
      supabase
    );

    let accessibleTeacherIds: string[] | null = null;
    if (shouldFilter && permissionCheck.scope) {
      const context = userContext || (await buildUserContext(user.id));
      accessibleTeacherIds = await getAccessibleTeacherIds(
        user.id,
        permissionCheck.scope,
        context,
        supabase
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const rawSearch = searchParams.get('search') || '';
    const search = sanitizeSearchInput(rawSearch);
    const employmentTypeId = searchParams.get('employment_type_id');
    const status = searchParams.get('status');
    const designation = searchParams.get('designation');
    const department = searchParams.get('department');

    const offset = (page - 1) * limit;

    let query = supabase
      .from('teachers')
      .select(
        `
        *,
        employment_types (
          id,
          code,
          name
        ),
        users:user_id (
          unique_id,
          status
        )
      `,
        { count: 'exact' }
      )
      .eq('is_active', true);

    query = applyTeacherIdFilter(query, accessibleTeacherIds);

    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,employee_id.ilike.%${search}%,personal_email.ilike.%${search}%,phone_primary.ilike.%${search}%`
      );
    }

    if (employmentTypeId) {
      query = query.eq('employment_type_id', employmentTypeId);
    }

    if (status) {
      query = query.eq('employment_status', status);
    }

    if (designation) {
      query = query.eq('designation', designation);
    }

    if (department) {
      query = query.eq('department', department);
    }

    const { data: countData, error: countError, count } = await query;

    if (countError) {
      console.error('Error counting teachers:', countError);
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching teachers:', error);
      return NextResponse.json(
        { error: 'Failed to fetch teachers' },
        { status: 500 }
      );
    }

    const teachersWithCounts = await Promise.all(
      (data || []).map(async (teacher: any) => {
        const [classTeacherResult, subjectTeacherResult] = await Promise.all([
          (supabase as any)
            .from('class_teachers')
            .select('id', { count: 'exact', head: true })
            .eq('teacher_id', teacher.id)
            .eq('is_active', true),
          (supabase as any)
            .from('subject_teachers')
            .select('id', { count: 'exact', head: true })
            .eq('teacher_id', teacher.id)
            .eq('is_active', true),
        ]);

        return {
          ...teacher,
          class_teacher_count: classTeacherResult.count || 0,
          subject_teacher_count: subjectTeacherResult.count || 0,
        };
      })
    );

    return NextResponse.json({
      data: teachersWithCounts,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Error in GET /api/teachers:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
