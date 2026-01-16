import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { findNextAvailableRollNumber, getRollNumberGaps } from '@/lib/utils/roll-number-helpers';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sectionId = searchParams.get('section_id');
    const academicYearId = searchParams.get('academic_year_id');

    if (!sectionId || !academicYearId) {
      return NextResponse.json(
        { error: 'section_id and academic_year_id are required' },
        { status: 400 }
      );
    }

    const supabase = createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { data: usedNumbers, error: usedNumbersError } = await (supabase as any)
      .rpc('get_used_roll_numbers', {
        p_section_id: sectionId,
        p_academic_year_id: academicYearId,
      });

    if (usedNumbersError) {
      throw usedNumbersError;
    }

    const usedRollNumbers = usedNumbers || [];
    const suggestedRollNumber = findNextAvailableRollNumber(usedRollNumbers);
    const availableGaps = getRollNumberGaps(usedRollNumbers);

    const rollNumberInfo = {
      suggested_roll_number: suggestedRollNumber,
      used_roll_numbers: usedRollNumbers,
      available_roll_numbers: availableGaps,
      total_students_in_section: usedRollNumbers.length,
    };

    return NextResponse.json(rollNumberInfo);
  } catch (error: any) {
    console.error('Error fetching available roll numbers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch available roll numbers' },
      { status: 500 }
    );
  }
}
