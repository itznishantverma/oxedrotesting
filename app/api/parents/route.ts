import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CreateParentInput } from '@/lib/types/parents';
import { checkPermission } from '@/lib/permissions/resolver';
import { buildUserContext } from '@/lib/permissions';
import {
  prepareScopeFilter,
  getAccessibleParentIds,
  applyParentIdFilter,
  sanitizeSearchInput,
} from '@/lib/permissions/scope-filter-utils';
import {
  validateCSRFToken,
  checkRateLimit,
  getClientIdentifier,
  validateEmail,
  validatePhone,
} from '@/lib/utils/security';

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

    const { shouldFilter, userContext } = await prepareScopeFilter(
      user.id,
      permissionCheck.scope,
      supabase
    );

    let accessibleParentIds: string[] | null = null;
    if (shouldFilter && permissionCheck.scope) {
      const context = userContext || (await buildUserContext(user.id));
      accessibleParentIds = await getAccessibleParentIds(
        user.id,
        permissionCheck.scope,
        context,
        supabase
      );
    }

    const searchParams = request.nextUrl.searchParams;

    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const rawSearch = searchParams.get('search') || '';
    const search = sanitizeSearchInput(rawSearch);
    const hasAccount = searchParams.get('has_account');
    const offset = (page - 1) * limit;

    let query = (supabase as any)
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
          is_primary_contact,
          students(id, first_name, last_name)
        )
      `, { count: 'exact' });

    query = applyParentIdFilter(query, accessibleParentIds);

    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,personal_email.ilike.%${search}%,phone_primary.ilike.%${search}%`
      );
    }

    if (hasAccount === 'true') {
      query = query.not('user_id', 'is', null);
    } else if (hasAccount === 'false') {
      query = query.is('user_id', null);
    }

    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) throw error;

    const parentsWithCounts = data?.map((parent: any) => ({
      ...parent,
      linked_students_count: parent.student_parents?.length || 0,
    }));

    return NextResponse.json({
      data: parentsWithCounts,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('Error fetching parents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch parents' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const csrfValidation = validateCSRFToken(request);
    if (!csrfValidation.valid) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }

    const clientId = getClientIdentifier(request);
    const rateLimit = checkRateLimit(`parents_create:${clientId}`, 30, 60000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rateLimit.resetTime - Date.now()) / 1000)) } }
      );
    }

    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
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

    const body: CreateParentInput = await request.json();

    if (body.personal_email && !validateEmail(body.personal_email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    if (body.phone_primary && !validatePhone(body.phone_primary)) {
      return NextResponse.json({ error: 'Invalid phone number format' }, { status: 400 });
    }

    const { create_account, ...parentData } = body;

    let user_id = null;

    if (create_account) {
      const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/parent-operations`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          operation: 'create_parent_with_account',
          data: {
            ...parentData,
            created_by: user.id,
          },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create parent with account');
      }

      return NextResponse.json(result);
    } else {
      const { data: parent, error } = await (supabase as any)
        .from('parents')
        .insert({
          ...parentData,
          user_id: null,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      return NextResponse.json({
        success: true,
        parent,
        message: 'Parent created successfully without account',
      });
    }
  } catch (error: any) {
    console.error('Error creating parent:', error);
    return NextResponse.json(
      { error: 'Failed to create parent' },
      { status: 500 }
    );
  }
}
