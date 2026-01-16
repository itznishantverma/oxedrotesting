import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import { isSuperAdmin } from '@/lib/permissions/db';
import { canAccessTeacher } from '@/lib/permissions/scope-filter-utils';
import { isValidUUID, validateCSRFToken, checkRateLimit, getClientIdentifier } from '@/lib/utils/security';

const SYSTEM_PROTECTED_FIELDS = ['id', 'employee_id', 'user_id', 'created_by', 'created_at', 'updated_at', 'is_active'];
const SUPERADMIN_ONLY_FIELDS = ['employee_id'];

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();

    if (!isValidUUID(params.id)) {
      return NextResponse.json({ error: 'Invalid teacher ID format' }, { status: 400 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const viewPermissionCheck = await checkPermission(
      user.id,
      'TEACHERS',
      'view',
      undefined,
      supabase
    );

    if (!viewPermissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const hasAccess = await canAccessTeacher(
      user.id,
      params.id,
      viewPermissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied to this teacher' },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from('teachers')
      .select(
        `
        *,
        employment_types (
          id,
          code,
          name,
          description
        ),
        users:user_id (
          id,
          unique_id,
          first_name,
          middle_name,
          last_name,
          status,
          password_reset_required
        )
      `
      )
      .eq('id', params.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching teacher:', error);
      return NextResponse.json(
        { error: 'Failed to fetch teacher' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Teacher not found' },
        { status: 404 }
      );
    }

    const updatePermissionCheck = await checkPermission(
      user.id,
      'TEACHERS',
      'update',
      undefined,
      supabase
    );

    const userIsSuperAdmin = await isSuperAdmin(user.id, supabase);

    const viewFields = viewPermissionCheck.fields || ['*'];
    const updateFields = updatePermissionCheck.allowed ? (updatePermissionCheck.fields || ['*']) : [];

    return NextResponse.json({
      data,
      permissions: {
        canUpdate: updatePermissionCheck.allowed,
        viewFields,
        updateFields,
        isSuperAdmin: userIsSuperAdmin,
      },
    });
  } catch (error) {
    console.error('Error in GET /api/teachers/[id]:', error);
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

    if (!isValidUUID(params.id)) {
      return NextResponse.json({ error: 'Invalid teacher ID format' }, { status: 400 });
    }

    const csrfCheck = validateCSRFToken(request);
    if (!csrfCheck.valid) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }

    const clientId = getClientIdentifier(request);
    const rateLimit = checkRateLimit(`patch-teacher:${clientId}`, 30, 60000);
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
      'TEACHERS',
      'update',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json(
        {
          error: 'Permission denied',
          details: {
            module: 'TEACHERS',
            action: 'update',
            reason: permissionCheck.reason || 'You do not have permission to update teachers',
          },
        },
        { status: 403 }
      );
    }

    const hasAccess = await canAccessTeacher(
      user.id,
      params.id,
      permissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        {
          error: 'Access denied',
          details: { reason: 'You do not have access to this teacher' },
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const userIsSuperAdmin = await isSuperAdmin(user.id, supabase);

    const permittedFields = permissionCheck.fields || [];
    const hasWildcardPermission = permittedFields.includes('*');

    const allEditableFields = [
      'first_name',
      'middle_name',
      'last_name',
      'date_of_birth',
      'gender',
      'blood_group',
      'nationality',
      'religion',
      'marital_status',
      'photo_url',
      'employment_type_id',
      'joining_date',
      'confirmation_date',
      'resignation_date',
      'employment_status',
      'designation',
      'department',
      'personal_email',
      'office_email',
      'phone_primary',
      'phone_alternate',
      'whatsapp_number',
      'address_line1',
      'address_line2',
      'city',
      'state',
      'country',
      'pincode',
      'address_same_as_permanent',
      'permanent_address_line1',
      'permanent_address_line2',
      'permanent_city',
      'permanent_state',
      'permanent_country',
      'permanent_pincode',
      'aadhar_number',
      'pan_number',
      'highest_qualification',
      'specialization',
      'additional_qualifications',
      'certifications',
      'previous_school_name',
      'previous_designation',
      'previous_experience_years',
      'total_experience_years',
      'joining_from_transfer',
      'bank_name',
      'bank_account_number',
      'bank_ifsc_code',
      'emergency_contact_name',
      'emergency_contact_phone',
      'emergency_contact_relation',
    ];

    const requestedFields = Object.keys(body);
    const deniedFields: string[] = [];
    const superAdminDeniedFields: string[] = [];
    const protectedFieldViolations: string[] = [];

    for (const field of requestedFields) {
      if (SYSTEM_PROTECTED_FIELDS.includes(field)) {
        protectedFieldViolations.push(field);
        continue;
      }

      if (SUPERADMIN_ONLY_FIELDS.includes(field) && !userIsSuperAdmin) {
        superAdminDeniedFields.push(field);
        continue;
      }

      if (!hasWildcardPermission && !permittedFields.includes(field)) {
        deniedFields.push(field);
      }
    }

    if (protectedFieldViolations.length > 0) {
      return NextResponse.json(
        {
          error: 'Cannot modify system-protected fields',
          details: {
            fields: protectedFieldViolations,
            reason: 'These fields are system-managed and cannot be modified',
          },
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
            allowedFields: hasWildcardPermission ? 'all' : permittedFields,
            superAdminRequired: superAdminDeniedFields,
            reason: 'You do not have permission to update these fields',
          },
        },
        { status: 403 }
      );
    }

    const updateData: Record<string, any> = {};
    for (const field of allEditableFields) {
      if (body[field] !== undefined) {
        if (hasWildcardPermission || permittedFields.includes(field)) {
          updateData[field] = body[field];
        }
      }
    }

    for (const field of SUPERADMIN_ONLY_FIELDS) {
      if (body[field] !== undefined && userIsSuperAdmin) {
        updateData[field] = body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    const { data: existingTeacher, error: fetchError } = await supabase
      .from('teachers')
      .select('user_id')
      .eq('id', params.id)
      .maybeSingle();

    if (fetchError) {
      console.error('Error fetching teacher:', fetchError);
      return NextResponse.json(
        { error: 'Failed to fetch teacher' },
        { status: 500 }
      );
    }

    if (!existingTeacher) {
      return NextResponse.json(
        { error: 'Teacher not found' },
        { status: 404 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('teachers')
      .update(updateData)
      .eq('id', params.id)
      .select(
        `
        *,
        employment_types (
          id,
          code,
          name
        )
      `
      )
      .single();

    if (error) {
      console.error('Error updating teacher:', error);
      return NextResponse.json(
        { error: 'Failed to update teacher' },
        { status: 500 }
      );
    }

    const nameFieldsUpdated =
      updateData.first_name !== undefined ||
      updateData.middle_name !== undefined ||
      updateData.last_name !== undefined;

    const teacherRecord = existingTeacher as { user_id: string | null };
    if (nameFieldsUpdated && teacherRecord.user_id) {
      const userUpdateData: Record<string, any> = {};
      if (updateData.first_name !== undefined) {
        userUpdateData.first_name = updateData.first_name;
      }
      if (updateData.middle_name !== undefined) {
        userUpdateData.middle_name = updateData.middle_name;
      }
      if (updateData.last_name !== undefined) {
        userUpdateData.last_name = updateData.last_name;
      }

      if (Object.keys(userUpdateData).length > 0) {
        const { error: userUpdateError } = await (supabase as any)
          .from('users')
          .update(userUpdateData)
          .eq('id', teacherRecord.user_id);

        if (userUpdateError) {
          console.error('Error syncing name to users table:', userUpdateError);
        }
      }
    }

    return NextResponse.json({
      data,
      message: 'Teacher updated successfully',
      updatedFields: Object.keys(updateData),
    });
  } catch (error) {
    console.error('Error in PATCH /api/teachers/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();

    if (!isValidUUID(params.id)) {
      return NextResponse.json({ error: 'Invalid teacher ID format' }, { status: 400 });
    }

    const csrfCheck = validateCSRFToken(request);
    if (!csrfCheck.valid) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await checkPermission(
      user.id,
      'TEACHERS',
      'delete',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const hasAccess = await canAccessTeacher(
      user.id,
      params.id,
      permissionCheck.scope,
      supabase
    );

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied to this teacher' },
        { status: 403 }
      );
    }

    const { error } = await (supabase as any)
      .from('teachers')
      .update({ is_active: false })
      .eq('id', params.id);

    if (error) {
      console.error('Error deleting teacher:', error);
      return NextResponse.json(
        { error: 'Failed to delete teacher' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in DELETE /api/teachers/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
