import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateAutoEmail } from '@/lib/utils/email-generation';
import { checkPermission } from '@/lib/permissions/resolver';

export async function GET() {
  try {
    const supabase = createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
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

    const { data: uniqueIds, error: uniqueIdsError } = await (supabase as any)
      .rpc('get_next_unique_ids')
      .single();

    if (uniqueIdsError) {
      throw uniqueIdsError;
    }

    const { data: sequenceNumbers, error: sequenceError } = await (supabase as any)
      .rpc('get_next_sequence_numbers')
      .single();

    if (sequenceError) {
      throw sequenceError;
    }

    const suggestions = {
      next_student_unique_id: uniqueIds.next_student_id,
      next_parent_unique_id: uniqueIds.next_parent_id,
      next_admission_number: sequenceNumbers.next_admission_number,
      next_enrollment_number: sequenceNumbers.next_enrollment_number,
      suggested_student_email: generateAutoEmail(uniqueIds.next_student_id),
      suggested_parent_email: generateAutoEmail(uniqueIds.next_parent_id),
    };

    return NextResponse.json(suggestions);
  } catch (error: any) {
    console.error('Error fetching ID suggestions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch ID suggestions' },
      { status: 500 }
    );
  }
}
