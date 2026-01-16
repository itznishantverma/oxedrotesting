import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import { buildUserContext } from '@/lib/permissions';
import {
  prepareScopeFilter,
  getAccessibleStudentIdsByScope,
  canAccessStudent,
} from '@/lib/permissions/scope-filter-utils';
import {
  isValidUUID,
  validateCSRFToken,
  checkRateLimit,
  getClientIdentifier,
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

    let accessibleStudentIds: string[] | null = null;
    if (shouldFilter && permissionCheck.scope) {
      const context = userContext || (await buildUserContext(user.id));
      accessibleStudentIds = await getAccessibleStudentIdsByScope(
        user.id,
        permissionCheck.scope,
        context,
        supabase
      );
    }

    const { searchParams } = new URL(request.url);
    const yearId = searchParams.get('year_id');
    const sectionId = searchParams.get('section_id');
    const studentId = searchParams.get('student_id');
    const status = searchParams.get('status');

    if (yearId && !isValidUUID(yearId)) {
      return NextResponse.json({ error: 'Invalid year_id' }, { status: 400 });
    }
    if (sectionId && !isValidUUID(sectionId)) {
      return NextResponse.json({ error: 'Invalid section_id' }, { status: 400 });
    }
    if (studentId && !isValidUUID(studentId)) {
      return NextResponse.json({ error: 'Invalid student_id' }, { status: 400 });
    }

    let query = supabase
      .from('enrollments')
      .select(
        `
        *,
        students (
          id,
          admission_number,
          first_name,
          middle_name,
          last_name,
          photo_url
        ),
        academic_years (
          id,
          year_name,
          is_current
        ),
        academic_sections!enrollments_academic_section_id_fkey (
          id,
          section_name,
          section_code,
          academic_classes (
            id,
            class_name,
            class_code
          )
        )
      `
      )
      .order('created_at', { ascending: false });

    if (accessibleStudentIds !== null) {
      if (accessibleStudentIds.length === 0) {
        query = query.eq('student_id', '00000000-0000-0000-0000-000000000000');
      } else {
        query = query.in('student_id', accessibleStudentIds);
      }
    }

    if (yearId) {
      query = query.eq('academic_year_id', yearId);
    }

    if (sectionId) {
      query = query.eq('academic_section_id', sectionId);
    }

    if (studentId) {
      query = query.eq('student_id', studentId);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching enrollments:', error);
      return NextResponse.json(
        { error: 'Failed to fetch enrollments' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error in GET /api/enrollments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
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
    const rateLimit = checkRateLimit(`enrollments_create:${clientId}`, 30, 60000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rateLimit.resetTime - Date.now()) / 1000)) } }
      );
    }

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
    const {
      student_id,
      academic_year_id,
      academic_section_id,
      roll_number,
      enrollment_number,
      enrollment_date,
      fees_category,
      transport_required,
      hostel_required,
      remarks,
    } = body;

    if (!student_id || !academic_year_id || !academic_section_id || !enrollment_number) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (!isValidUUID(student_id)) {
      return NextResponse.json({ error: 'Invalid student_id format' }, { status: 400 });
    }
    if (!isValidUUID(academic_year_id)) {
      return NextResponse.json({ error: 'Invalid academic_year_id format' }, { status: 400 });
    }
    if (!isValidUUID(academic_section_id)) {
      return NextResponse.json({ error: 'Invalid academic_section_id format' }, { status: 400 });
    }

    const hasStudentAccess = await canAccessStudent(
      user.id,
      student_id,
      permissionCheck.scope,
      supabase
    );

    if (!hasStudentAccess) {
      return NextResponse.json(
        { error: 'Access denied to this student' },
        { status: 403 }
      );
    }

    const { data: existingActive, error: checkError } = await supabase
      .from('enrollments')
      .select('id')
      .eq('student_id', student_id)
      .eq('status', 'active')
      .maybeSingle();

    if (checkError) {
      console.error('Error checking existing enrollment:', checkError);
      return NextResponse.json(
        { error: 'Failed to check existing enrollment' },
        { status: 500 }
      );
    }

    if (existingActive) {
      return NextResponse.json(
        { error: 'Student already has an active enrollment' },
        { status: 409 }
      );
    }

    const { data: capacityData } = await supabase.rpc('check_section_capacity', {
      p_section_id: academic_section_id,
      p_academic_year_id: academic_year_id,
    } as any);

    if (capacityData && (capacityData as any[]).length > 0) {
      const capacity = (capacityData as any[])[0];
      if (!capacity.is_available) {
        return NextResponse.json(
          { error: 'Section is at maximum capacity' },
          { status: 409 }
        );
      }
    }

    const { data, error } = await supabase
      .from('enrollments')
      .insert({
        student_id,
        academic_year_id,
        academic_section_id,
        roll_number,
        enrollment_number,
        enrollment_date: enrollment_date || new Date().toISOString().split('T')[0],
        fees_category,
        transport_required: transport_required ?? false,
        hostel_required: hostel_required ?? false,
        remarks,
        status: 'active',
        created_by: user.id,
      } as any)
      .select(
        `
        *,
        students (
          id,
          admission_number,
          first_name,
          middle_name,
          last_name
        ),
        academic_years (
          id,
          year_name
        ),
        academic_sections!enrollments_academic_section_id_fkey (
          id,
          section_name,
          academic_classes (
            id,
            class_name
          )
        )
      `
      )
      .single();

    if (error) {
      console.error('Error creating enrollment:', error);
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'Student is already enrolled in this academic year' },
          { status: 409 }
        );
      }
      if (error.code === '23503') {
        return NextResponse.json(
          { error: 'Invalid reference: student, year, or section does not exist' },
          { status: 400 }
        );
      }
      if (error.code === '42501') {
        return NextResponse.json(
          { error: 'Permission denied by database policy' },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to create enrollment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/enrollments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
