import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import {
  filterStudentsListData,
  ALWAYS_VISIBLE_FIELDS,
  buildUserContext,
} from '@/lib/permissions';
import {
  prepareScopeFilter,
  getAccessibleStudentIdsByScope,
  applyStudentIdFilter,
  sanitizeSearchInput,
} from '@/lib/permissions/scope-filter-utils';
import {
  isValidUUID,
  validateCSRFToken,
  checkRateLimit,
  getClientIdentifier,
  sanitizeString,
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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const rawSearch = searchParams.get('search') || '';
    const search = sanitizeSearchInput(rawSearch);
    const classId = searchParams.get('class_id');
    const sectionId = searchParams.get('section_id');
    const yearId = searchParams.get('year_id');
    const status = searchParams.get('status');

    if (classId && !isValidUUID(classId)) {
      return NextResponse.json({ error: 'Invalid class_id' }, { status: 400 });
    }
    if (sectionId && !isValidUUID(sectionId)) {
      return NextResponse.json({ error: 'Invalid section_id' }, { status: 400 });
    }
    if (yearId && !isValidUUID(yearId)) {
      return NextResponse.json({ error: 'Invalid year_id' }, { status: 400 });
    }

    const offset = (page - 1) * limit;

    let query = supabase
      .from('students')
      .select(
        `
        *,
        users:user_id (
          first_name,
          middle_name,
          last_name
        ),
        enrollments (
          id,
          academic_year_id,
          academic_section_id,
          roll_number,
          enrollment_number,
          status,
          academic_years (
            year_name
          ),
          academic_sections!enrollments_academic_section_id_fkey (
            section_name,
            academic_classes (
              class_name
            )
          )
        )
      `,
        { count: 'exact' }
      )
      .is('deleted_at', null);

    query = applyStudentIdFilter(query, accessibleStudentIds);

    if (search) {
      query = query.or(
        `admission_number.ilike.%${search}%,roll_number.ilike.%${search}%`
      );
    }

    if (yearId) {
      query = query.eq('enrollments.academic_year_id', yearId);
    }

    if (sectionId) {
      query = query.eq('enrollments.academic_section_id', sectionId);
    }

    if (status) {
      query = query.eq('enrollments.status', status);
    }

    const { data: countData, error: countError, count } = await query;

    if (countError) {
      console.error('Error counting students:', countError);
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching students:', error);
      return NextResponse.json(
        { error: 'Failed to fetch students' },
        { status: 500 }
      );
    }

    const transformedData = (data as any[])?.map((student: any) => {
      const currentEnrollment = student.enrollments?.find(
        (e: any) => e.status === 'active'
      );

      const transformed = {
        ...student,
        first_name: student.users?.first_name,
        middle_name: student.users?.middle_name,
        last_name: student.users?.last_name,
        current_enrollment: currentEnrollment
          ? {
              id: currentEnrollment.id,
              academic_year_name: currentEnrollment.academic_years?.year_name || '',
              class_name:
                currentEnrollment.academic_sections?.academic_classes?.class_name || '',
              section_name: currentEnrollment.academic_sections?.section_name || '',
              roll_number: currentEnrollment.roll_number,
              status: currentEnrollment.status,
            }
          : null,
      };

      delete transformed.users;
      return transformed;
    });

    const viewFields = permissionCheck.fields;
    const { data: filteredData, allowedFields } = filterStudentsListData(
      transformedData || [],
      viewFields
    );

    return NextResponse.json({
      data: filteredData,
      allowedFields,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Error in GET /api/students:', error);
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
    const rateLimit = checkRateLimit(`students_create:${clientId}`, 30, 60000);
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

    const requiredFields = [
      'admission_number',
      'date_of_birth',
      'gender',
      'address_line1',
      'city',
      'state',
      'pincode',
      'emergency_contact_name',
      'emergency_contact_phone',
      'emergency_contact_relation',
    ];

    const missingFields = requiredFields.filter((field) => !body[field]);

    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }

    if (body.user_id && !isValidUUID(body.user_id)) {
      return NextResponse.json({ error: 'Invalid user_id format' }, { status: 400 });
    }

    const studentData: any = {
      admission_number: body.admission_number,
      roll_number: body.roll_number,
      date_of_birth: body.date_of_birth,
      gender: body.gender,
      blood_group: body.blood_group,
      category: body.category,
      nationality: body.nationality || 'Indian',
      religion: body.religion,
      aadhar_number: body.aadhar_number,
      phone: body.phone,
      email: body.email,
      address_line1: body.address_line1,
      address_line2: body.address_line2,
      city: body.city,
      state: body.state,
      country: body.country || 'India',
      pincode: body.pincode,
      emergency_contact_name: body.emergency_contact_name,
      emergency_contact_phone: body.emergency_contact_phone,
      emergency_contact_relation: body.emergency_contact_relation,
      medical_conditions: body.medical_conditions,
      allergies: body.allergies,
      previous_school: body.previous_school,
      tc_number: body.tc_number,
      tc_date: body.tc_date,
      notes: body.notes,
      user_id: body.user_id || null,
    };

    const { data, error } = await supabase
      .from('students')
      .insert(studentData)
      .select(
        `
        *,
        users:user_id (
          first_name,
          middle_name,
          last_name
        )
      `
      )
      .single();

    if (error) {
      console.error('Error creating student:', error);
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'Admission number already exists' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to create student' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/students:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
