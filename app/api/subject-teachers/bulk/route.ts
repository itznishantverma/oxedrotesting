import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

interface BulkAssignment {
  section_id: string;
  subject_id: string;
  periods_per_week?: number;
}

interface AssignmentResult {
  success: boolean;
  section_id: string;
  subject_id: string;
  section_name?: string;
  subject_name?: string;
  error?: string;
}

export async function POST(request: NextRequest) {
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
      'update',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { teacher_id, academic_year_id, assignments } = body as {
      teacher_id: string;
      academic_year_id: string;
      assignments: BulkAssignment[];
    };

    if (!teacher_id || !academic_year_id) {
      return NextResponse.json(
        { error: 'teacher_id and academic_year_id are required' },
        { status: 400 }
      );
    }

    if (!assignments || !Array.isArray(assignments) || assignments.length === 0) {
      return NextResponse.json(
        { error: 'assignments array is required and must not be empty' },
        { status: 400 }
      );
    }

    const { data: teacher } = await (supabase as any)
      .from('teachers')
      .select('id, first_name, last_name')
      .eq('id', teacher_id)
      .eq('is_active', true)
      .maybeSingle();

    if (!teacher) {
      return NextResponse.json(
        { error: 'Teacher not found or inactive' },
        { status: 400 }
      );
    }

    const sectionIds = [...new Set(assignments.map((a) => a.section_id))];
    const subjectIds = [...new Set(assignments.map((a) => a.subject_id))];

    const { data: sections } = await (supabase as any)
      .from('academic_sections')
      .select('id, section_name, academic_classes(class_name)')
      .in('id', sectionIds);

    const { data: subjects } = await (supabase as any)
      .from('subjects')
      .select('id, subject_name')
      .in('id', subjectIds);

    const sectionMap = new Map<string, string>(
      (sections || []).map((s: any) => [
        s.id,
        `${s.academic_classes?.class_name} - ${s.section_name}`,
      ] as [string, string])
    );

    const subjectMap = new Map<string, string>(
      (subjects || []).map((s: any) => [s.id, s.subject_name] as [string, string])
    );

    const { data: sectionSubjects } = await (supabase as any)
      .from('section_subjects')
      .select('section_id, subject_id, periods_per_week')
      .eq('academic_year_id', academic_year_id)
      .eq('is_active', true)
      .in('section_id', sectionIds)
      .in('subject_id', subjectIds);

    const sectionSubjectMap = new Map<string, number>(
      (sectionSubjects || []).map((ss: any) => [
        `${ss.section_id}-${ss.subject_id}`,
        ss.periods_per_week,
      ] as [string, number])
    );

    const { data: existingAssignments } = await (supabase as any)
      .from('subject_teachers')
      .select('section_id, subject_id')
      .eq('teacher_id', teacher_id)
      .eq('academic_year_id', academic_year_id)
      .eq('is_active', true)
      .in('section_id', sectionIds)
      .in('subject_id', subjectIds);

    const existingSet = new Set(
      (existingAssignments || []).map(
        (e: any) => `${e.section_id}-${e.subject_id}`
      )
    );

    const results: AssignmentResult[] = [];
    const toInsert: any[] = [];

    for (const assignment of assignments) {
      const key = `${assignment.section_id}-${assignment.subject_id}`;
      const sectionName = sectionMap.get(assignment.section_id) || 'Unknown Section';
      const subjectName = subjectMap.get(assignment.subject_id) || 'Unknown Subject';

      if (!sectionMap.has(assignment.section_id)) {
        results.push({
          success: false,
          section_id: assignment.section_id,
          subject_id: assignment.subject_id,
          section_name: sectionName,
          subject_name: subjectName,
          error: 'Section not found',
        });
        continue;
      }

      if (!subjectMap.has(assignment.subject_id)) {
        results.push({
          success: false,
          section_id: assignment.section_id,
          subject_id: assignment.subject_id,
          section_name: sectionName,
          subject_name: subjectName,
          error: 'Subject not found',
        });
        continue;
      }

      if (!sectionSubjectMap.has(key)) {
        results.push({
          success: false,
          section_id: assignment.section_id,
          subject_id: assignment.subject_id,
          section_name: sectionName,
          subject_name: subjectName,
          error: 'Subject is not configured for this section. Add it in Academic Settings first.',
        });
        continue;
      }

      if (existingSet.has(key)) {
        results.push({
          success: false,
          section_id: assignment.section_id,
          subject_id: assignment.subject_id,
          section_name: sectionName,
          subject_name: subjectName,
          error: 'Teacher is already assigned to this subject in this section',
        });
        continue;
      }

      const defaultPeriods = sectionSubjectMap.get(key) ?? 4;
      const periodsPerWeek = assignment.periods_per_week ?? defaultPeriods;

      toInsert.push({
        teacher_id,
        section_id: assignment.section_id,
        subject_id: assignment.subject_id,
        academic_year_id,
        periods_per_week: periodsPerWeek,
        assigned_date: new Date().toISOString().split('T')[0],
        is_active: true,
        created_by: user.id,
      });

      results.push({
        success: true,
        section_id: assignment.section_id,
        subject_id: assignment.subject_id,
        section_name: sectionName,
        subject_name: subjectName,
      });
    }

    if (toInsert.length > 0) {
      const { error: insertError } = await (supabase as any)
        .from('subject_teachers')
        .insert(toInsert);

      if (insertError) {
        console.error('Error inserting subject teachers:', insertError);
        for (const result of results) {
          if (result.success) {
            result.success = false;
            result.error = 'Database error during insert';
          }
        }
      }
    }

    const successCount = results.filter((r) => r.success).length;
    const failureCount = results.filter((r) => !r.success).length;

    return NextResponse.json({
      success: failureCount === 0,
      summary: {
        total: assignments.length,
        succeeded: successCount,
        failed: failureCount,
      },
      results,
    });
  } catch (error) {
    console.error('Error in POST /api/subject-teachers/bulk:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
