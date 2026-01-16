import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import { isSuperAdmin } from '@/lib/permissions/db';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { id: studentId } = params;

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

    const { data: student } = await supabase
      .from('students')
      .select('id')
      .eq('id', studentId)
      .is('deleted_at', null)
      .maybeSingle();

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const body = await request.json();
    const {
      academic_year_id,
      academic_section_id,
      roll_number,
      enrollment_number,
      enrollment_date,
      deactivate_existing = true,
    } = body;

    if (!academic_year_id || !academic_section_id) {
      return NextResponse.json(
        { error: 'academic_year_id and academic_section_id are required' },
        { status: 400 }
      );
    }

    const { data: rpcResult, error: rpcError } = await (supabase.rpc as any)(
      'create_student_enrollment',
      {
        p_student_id: studentId,
        p_performing_user_id: user.id,
        p_academic_year_id: academic_year_id,
        p_academic_section_id: academic_section_id,
        p_roll_number: roll_number || null,
        p_enrollment_number: enrollment_number || null,
        p_enrollment_date: enrollment_date || null,
        p_deactivate_existing: deactivate_existing,
      }
    );

    if (rpcError) {
      console.error('Error in create_student_enrollment:', rpcError);
      if (rpcError.code === '42501') {
        return NextResponse.json(
          { error: 'Permission denied by database policy' },
          { status: 403 }
        );
      }
      const errorDetail = process.env.NODE_ENV === 'development'
        ? `: ${rpcError.message || rpcError.code || 'Unknown error'}`
        : '';
      return NextResponse.json(
        { error: `Failed to create enrollment${errorDetail}` },
        { status: 500 }
      );
    }

    const result = rpcResult as {
      success: boolean;
      error?: string;
      enrollment_id?: string;
      enrollment_number?: string;
      class_name?: string;
      section_name?: string;
    };

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to create enrollment' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      data: {
        enrollment_id: result.enrollment_id,
        enrollment_number: result.enrollment_number,
        class_name: result.class_name,
        section_name: result.section_name,
      },
      message: 'Enrollment created successfully',
    }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/students/[id]/enrollment:', error);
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
    const { id: studentId } = params;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userIsSuperAdmin = await isSuperAdmin(user.id, supabase);

    if (!userIsSuperAdmin) {
      return NextResponse.json(
        { error: 'Only super admins can change student class/section' },
        { status: 403 }
      );
    }

    const { data: student } = await supabase
      .from('students')
      .select('id')
      .eq('id', studentId)
      .is('deleted_at', null)
      .maybeSingle();

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const body = await request.json();
    const { enrollment_id, new_section_id, new_roll_number, reason } = body;

    if (!enrollment_id || !new_section_id) {
      return NextResponse.json(
        { error: 'enrollment_id and new_section_id are required' },
        { status: 400 }
      );
    }

    const { data: enrollment } = await supabase
      .from('enrollments')
      .select('student_id')
      .eq('id', enrollment_id)
      .maybeSingle();

    if (!enrollment || (enrollment as { student_id: string }).student_id !== studentId) {
      return NextResponse.json(
        { error: 'Enrollment not found or does not belong to this student' },
        { status: 404 }
      );
    }

    const { data: rpcResult, error: rpcError } = await (supabase.rpc as any)(
      'update_student_enrollment_class',
      {
        p_enrollment_id: enrollment_id,
        p_performing_user_id: user.id,
        p_new_section_id: new_section_id,
        p_new_roll_number: new_roll_number || null,
        p_reason: reason || null,
      }
    );

    if (rpcError) {
      console.error('Error in update_student_enrollment_class:', rpcError);
      if (rpcError.code === '42501') {
        return NextResponse.json(
          { error: 'Permission denied by database policy' },
          { status: 403 }
        );
      }
      const errorDetail = process.env.NODE_ENV === 'development'
        ? `: ${rpcError.message || rpcError.code || 'Unknown error'}`
        : '';
      return NextResponse.json(
        { error: `Failed to update enrollment${errorDetail}` },
        { status: 500 }
      );
    }

    const result = rpcResult as {
      success: boolean;
      error?: string;
      old_class?: string;
      old_section?: string;
      new_class?: string;
      new_section?: string;
    };

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to update enrollment' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      data: {
        old_class: result.old_class,
        old_section: result.old_section,
        new_class: result.new_class,
        new_section: result.new_section,
      },
      message: 'Enrollment class/section updated successfully',
    });
  } catch (error) {
    console.error('Error in PATCH /api/students/[id]/enrollment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
