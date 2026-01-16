import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import { isSuperAdmin } from '@/lib/permissions/db';
import {
  filterStudentData,
  stripRestrictedFieldsFromUpdate,
  getEffectiveAllowedFields,
  ALWAYS_VISIBLE_FIELDS,
  PARENT_LIGHTWEIGHT_FIELDS,
} from '@/lib/permissions';
import { canAccessStudent } from '@/lib/permissions/scope-filter-utils';
import { isValidUUID, validateCSRFToken, checkRateLimit, getClientIdentifier } from '@/lib/utils/security';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { id } = params;

    if (!isValidUUID(id)) {
      return NextResponse.json({ error: 'Invalid student ID format' }, { status: 400 });
    }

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

    const hasAccess = await canAccessStudent(
      user.id,
      id,
      permissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied to this student' },
        { status: 403 }
      );
    }

    const { data: student, error } = await supabase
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
        )
      `
      )
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      console.error('Error fetching student:', error);
      return NextResponse.json(
        { error: 'Failed to fetch student' },
        { status: 500 }
      );
    }

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    let parentsData: any[] = [];
    const viewFields = permissionCheck.fields;
    const hasParentsAccess =
      viewFields.includes('*') ||
      viewFields.includes('parents') ||
      viewFields.includes('student_parents');

    if (hasParentsAccess) {
      const { data: studentParents } = await supabase
        .from('student_parents')
        .select(
          `
          *,
          parent:parents(
            id,
            first_name,
            middle_name,
            last_name,
            phone_primary,
            phone_alternate,
            personal_email,
            office_email,
            occupation,
            education,
            income_bracket,
            aadhar_number,
            address_line1,
            address_line2,
            city,
            state,
            country,
            pincode,
            user_id
          )
        `
        )
        .eq('student_id', id)
        .order('is_primary_contact', { ascending: false });

      parentsData = studentParents || [];
    }

    const studentData = student as any;
    const transformedStudent: Record<string, any> = {
      ...studentData,
      first_name: studentData.users?.first_name,
      middle_name: studentData.users?.middle_name,
      last_name: studentData.users?.last_name,
      current_enrollment: studentData.enrollments?.find(
        (e: any) => e.status === 'active'
      ),
      parents: parentsData,
    };

    delete transformedStudent.users;

    const filteredStudent = filterStudentData(transformedStudent, viewFields);

    const updatePermissionCheck = await checkPermission(
      user.id,
      'STUDENTS',
      'update',
      undefined,
      supabase
    );

    const updateFields = updatePermissionCheck.allowed
      ? updatePermissionCheck.fields
      : [];

    const fieldPermissions = getEffectiveAllowedFields(viewFields, updateFields);

    const userIsSuperAdmin = await isSuperAdmin(user.id, supabase);

    return NextResponse.json({
      data: filteredStudent,
      permissions: {
        canUpdate: updatePermissionCheck.allowed,
        viewFields: filteredStudent._allowedFields,
        updateFields: updateFields.includes('*')
          ? filteredStudent._allowedFields.filter(
              (f) => !['id', 'created_at', 'updated_at', 'deleted_at'].includes(f)
            )
          : updateFields,
        fieldPermissions,
        isSuperAdmin: userIsSuperAdmin,
        enrollment: {
          canEditCurrent: updatePermissionCheck.allowed,
          canEditHistorical: userIsSuperAdmin,
          superAdminOnlyFields: ['enrollment_number', 'admission_number'],
        },
        parents: {
          lightweightEditableFields: PARENT_LIGHTWEIGHT_FIELDS,
          canEditFullProfile: userIsSuperAdmin,
        },
      },
    });
  } catch (error) {
    console.error('Error in GET /api/students/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { id } = params;

    if (!isValidUUID(id)) {
      return NextResponse.json({ error: 'Invalid student ID format' }, { status: 400 });
    }

    const csrfCheck = validateCSRFToken(request);
    if (!csrfCheck.valid) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }

    const clientId = getClientIdentifier(request);
    const rateLimit = checkRateLimit(`patch-student:${clientId}`, 30, 60000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        {
          status: 429,
          headers: { 'Retry-After': String(Math.ceil((rateLimit.resetTime - Date.now()) / 1000)) }
        }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await checkPermission(
      user.id,
      'STUDENTS',
      'update',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json(
        {
          error: 'Permission denied',
          details: {
            module: 'STUDENTS',
            action: 'update',
            reason: permissionCheck.reason || 'You do not have permission to update students'
          }
        },
        { status: 403 }
      );
    }

    const hasAccess = await canAccessStudent(
      user.id,
      id,
      permissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        {
          error: 'Access denied',
          details: {
            reason: 'You do not have access to this student'
          }
        },
        { status: 403 }
      );
    }

    const { data: existingStudentData } = await supabase
      .from('students')
      .select('id, user_id')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (!existingStudentData) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const body = await request.json();
    const userIsSuperAdmin = await isSuperAdmin(user.id, supabase);

    const allowedUpdateFields = permissionCheck.fields;
    const hasWildcardPermission = allowedUpdateFields.includes('*');

    const requestedFields = Object.keys(body).filter(k => k !== 'enrollment' && k !== 'parents');
    const deniedFields: string[] = [];

    if (!hasWildcardPermission) {
      for (const field of requestedFields) {
        if (!allowedUpdateFields.includes(field)) {
          deniedFields.push(field);
        }
      }
    }

    const superAdminOnlyStudentFields = ['admission_number'];
    const superAdminDeniedFields: string[] = [];

    for (const field of superAdminOnlyStudentFields) {
      if (field in body && !userIsSuperAdmin) {
        superAdminDeniedFields.push(field);
      }
    }

    const systemProtectedFields = ['id', 'created_at', 'updated_at', 'deleted_at', 'user_id'];
    const protectedFieldViolations = requestedFields.filter(f => systemProtectedFields.includes(f));

    if (protectedFieldViolations.length > 0) {
      return NextResponse.json(
        {
          error: 'Cannot modify system-protected fields',
          details: {
            fields: protectedFieldViolations,
            reason: 'These fields are system-managed and cannot be modified'
          }
        },
        { status: 400 }
      );
    }

    if (deniedFields.length > 0 || superAdminDeniedFields.length > 0) {
      const allDenied = [...deniedFields, ...superAdminDeniedFields];
      return NextResponse.json(
        {
          error: 'Permission denied for some fields',
          details: {
            deniedFields: allDenied,
            allowedFields: hasWildcardPermission ? 'all' : allowedUpdateFields,
            superAdminRequired: superAdminDeniedFields,
            reason: 'You do not have permission to update these fields'
          }
        },
        { status: 403 }
      );
    }

    const filteredUpdateData = stripRestrictedFieldsFromUpdate(
      body,
      allowedUpdateFields
    );

    const studentTableFields = [
      'date_of_birth',
      'gender',
      'blood_group',
      'category',
      'nationality',
      'religion',
      'aadhar_number',
      'phone',
      'email',
      'address_line1',
      'address_line2',
      'city',
      'state',
      'country',
      'pincode',
      'emergency_contact_name',
      'emergency_contact_phone',
      'emergency_contact_relation',
      'medical_conditions',
      'allergies',
      'previous_school',
      'previous_class',
      'transfer_certificate_number',
      'birth_certificate_number',
      'special_needs',
      'photo_url',
      'is_active',
    ];

    const studentData: Record<string, any> = {};
    for (const field of studentTableFields) {
      if (field in filteredUpdateData) {
        if (hasWildcardPermission || allowedUpdateFields.includes(field)) {
          studentData[field] = filteredUpdateData[field];
        }
      }
    }

    for (const field of superAdminOnlyStudentFields) {
      if (field in filteredUpdateData && userIsSuperAdmin) {
        studentData[field] = filteredUpdateData[field];
      }
    }

    const userFields = ['first_name', 'middle_name', 'last_name'];
    const userData: Record<string, any> = {};
    for (const field of userFields) {
      if (field in filteredUpdateData) {
        if (hasWildcardPermission || allowedUpdateFields.includes(field)) {
          userData[field] = filteredUpdateData[field];
        }
      }
    }

    let enrollmentData: Record<string, any> | null = null;
    if (body.enrollment) {
      const enrollmentFields = ['roll_number', 'status', 'remarks', 'fees_category', 'transport_required', 'hostel_required'];
      const superAdminOnlyEnrollmentFields = ['enrollment_number'];

      if (body.enrollment.id) {
        const { data: existingEnrollment } = await supabase
          .from('enrollments')
          .select('status, student_id')
          .eq('id', body.enrollment.id)
          .maybeSingle();

        const enrollment = existingEnrollment as { status: string; student_id: string } | null;

        if (!enrollment) {
          return NextResponse.json(
            { error: 'Enrollment not found' },
            { status: 404 }
          );
        }

        if (enrollment.student_id !== id) {
          return NextResponse.json(
            { error: 'Enrollment does not belong to this student' },
            { status: 400 }
          );
        }

        const isHistorical = enrollment.status !== 'active';

        if (isHistorical && !userIsSuperAdmin) {
          return NextResponse.json(
            {
              error: 'Permission denied',
              details: {
                reason: 'Only super admins can modify historical enrollments'
              }
            },
            { status: 403 }
          );
        }

        enrollmentData = { id: body.enrollment.id };

        for (const field of enrollmentFields) {
          if (field in body.enrollment) {
            enrollmentData[field] = body.enrollment[field];
          }
        }

        for (const field of superAdminOnlyEnrollmentFields) {
          if (field in body.enrollment) {
            if (userIsSuperAdmin) {
              enrollmentData[field] = body.enrollment[field];
            } else {
              return NextResponse.json(
                {
                  error: 'Permission denied',
                  details: {
                    field,
                    reason: 'Only super admins can modify enrollment_number'
                  }
                },
                { status: 403 }
              );
            }
          }
        }
      }
    }

    let parentsData: Record<string, any>[] | null = null;
    if (body.parents && Array.isArray(body.parents)) {
      parentsData = [];
      for (const parentUpdate of body.parents) {
        if (!parentUpdate.id) continue;

        const { data: existingParent } = await supabase
          .from('student_parents')
          .select('id, student_id')
          .eq('id', parentUpdate.student_parent_id)
          .maybeSingle();

        const parentLink = existingParent as { id: string; student_id: string } | null;
        if (!parentLink || parentLink.student_id !== id) {
          return NextResponse.json(
            { error: 'Invalid parent link for this student' },
            { status: 400 }
          );
        }

        const parentFields: Record<string, any> = { id: parentUpdate.id };

        for (const field of PARENT_LIGHTWEIGHT_FIELDS) {
          if (field in parentUpdate) {
            parentFields[field] = parentUpdate[field];
          }
        }

        const disallowedParentFields = Object.keys(parentUpdate).filter(
          f => !PARENT_LIGHTWEIGHT_FIELDS.includes(f) &&
               !['id', 'student_parent_id', 'is_primary_contact'].includes(f)
        );

        if (disallowedParentFields.length > 0 && !userIsSuperAdmin) {
          return NextResponse.json(
            {
              error: 'Permission denied for parent fields',
              details: {
                fields: disallowedParentFields,
                allowedFields: PARENT_LIGHTWEIGHT_FIELDS,
                reason: 'Only lightweight contact fields can be edited from student profile'
              }
            },
            { status: 403 }
          );
        }

        if ('is_primary_contact' in parentUpdate) {
          parentFields.is_primary_contact = parentUpdate.is_primary_contact;
        }

        if ('student_parent_id' in parentUpdate) {
          parentFields.student_parent_id = parentUpdate.student_parent_id;
        }

        parentsData.push(parentFields);
      }
    }

    const { data: rpcResult, error: rpcError } = await (supabase.rpc as any)(
      'update_student_complete',
      {
        p_student_id: id,
        p_performing_user_id: user.id,
        p_student_data: Object.keys(studentData).length > 0 ? studentData : null,
        p_user_data: Object.keys(userData).length > 0 ? userData : null,
        p_enrollment_data: enrollmentData,
        p_parents_data: parentsData && parentsData.length > 0 ? parentsData : null,
      }
    );

    if (rpcError) {
      console.error('Error in update_student_complete:', rpcError);
      return NextResponse.json(
        { error: 'Failed to update student' },
        { status: 500 }
      );
    }

    const result = rpcResult as { success: boolean; error?: string; updates?: string[] };
    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Update failed' },
        { status: 400 }
      );
    }

    const { data: updatedStudent, error: fetchError } = await supabase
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
        )
      `
      )
      .eq('id', id)
      .single();

    if (fetchError) {
      console.error('Error fetching updated student:', fetchError);
      return NextResponse.json(
        { error: 'Student updated but failed to fetch result' },
        { status: 500 }
      );
    }

    const viewPermission = await checkPermission(
      user.id,
      'STUDENTS',
      'view',
      undefined,
      supabase
    );

    const viewFields = viewPermission.fields;

    const updatedData = updatedStudent as any;
    const transformedStudent: Record<string, any> = {
      ...updatedData,
      first_name: updatedData.users?.first_name,
      middle_name: updatedData.users?.middle_name,
      last_name: updatedData.users?.last_name,
      current_enrollment: updatedData.enrollments?.find(
        (e: any) => e.status === 'active'
      ),
    };

    delete transformedStudent.users;

    const filteredStudent = filterStudentData(transformedStudent, viewFields);

    return NextResponse.json({
      data: filteredStudent,
      message: 'Student updated successfully',
      updatedFields: result.updates || [],
    });
  } catch (error) {
    console.error('Error in PATCH /api/students/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
