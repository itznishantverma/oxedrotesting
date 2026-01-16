import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { LinkParentToStudentInput } from '@/lib/types/parents';
import { checkPermission } from '@/lib/permissions/resolver';
import {
  isValidUUID,
  validateCSRFToken,
  checkRateLimit,
  getClientIdentifier,
} from '@/lib/utils/security';

export async function POST(request: NextRequest) {
  try {
    const csrfValidation = validateCSRFToken(request);
    if (!csrfValidation.valid) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }

    const clientId = getClientIdentifier(request);
    const rateLimit = checkRateLimit(`student_parents_create:${clientId}`, 30, 60000);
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
      'update',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body: LinkParentToStudentInput = await request.json();
    const { student_id, parent_id, relationship, is_primary_contact } = body;

    if (!student_id || !isValidUUID(student_id)) {
      return NextResponse.json({ error: 'Invalid student_id' }, { status: 400 });
    }
    if (!parent_id || !isValidUUID(parent_id)) {
      return NextResponse.json({ error: 'Invalid parent_id' }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from('student_parents')
      .select('id')
      .eq('student_id', student_id)
      .eq('parent_id', parent_id)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: 'This parent is already linked to the student' },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase as any)
      .from('student_parents')
      .insert({
        student_id,
        parent_id,
        relationship,
        is_primary_contact: is_primary_contact || false,
      })
      .select(`
        *,
        parent:parents(*),
        student:students(*)
      `)
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
      message: 'Parent linked to student successfully',
    });
  } catch (error: any) {
    console.error('Error linking parent to student:', error);
    return NextResponse.json(
      { error: 'Failed to link parent to student' },
      { status: 500 }
    );
  }
}
