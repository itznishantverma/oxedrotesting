import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

interface BulkSubjectEntry {
  subject_id: string;
  periods_per_week?: number;
  is_mandatory?: boolean;
}

interface BulkResult {
  success: boolean;
  subject_id: string;
  subject_name: string;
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
      'create',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { section_id, academic_year_id, subjects } = body as {
      section_id: string;
      academic_year_id: string;
      subjects: BulkSubjectEntry[];
    };

    if (!section_id || !academic_year_id) {
      return NextResponse.json(
        { error: 'section_id and academic_year_id are required' },
        { status: 400 }
      );
    }

    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return NextResponse.json(
        { error: 'subjects array is required and must not be empty' },
        { status: 400 }
      );
    }

    const subjectIds = subjects.map((s) => s.subject_id);
    const { data: subjectData } = await (supabase as any)
      .from('subjects')
      .select('id, subject_name')
      .in('id', subjectIds);

    const subjectMap = new Map<string, string>(
      (subjectData || []).map((s: any) => [s.id, s.subject_name] as [string, string])
    );

    const { data: existingEntries } = await (supabase as any)
      .from('section_subjects')
      .select('subject_id')
      .eq('section_id', section_id)
      .eq('academic_year_id', academic_year_id)
      .in('subject_id', subjectIds);

    const existingSubjectIds = new Set(
      (existingEntries || []).map((e: any) => e.subject_id)
    );

    const results: BulkResult[] = [];
    const toInsert: any[] = [];

    for (const entry of subjects) {
      const subjectName = subjectMap.get(entry.subject_id) || 'Unknown';

      if (!subjectMap.has(entry.subject_id)) {
        results.push({
          success: false,
          subject_id: entry.subject_id,
          subject_name: subjectName,
          error: 'Subject not found',
        });
        continue;
      }

      if (existingSubjectIds.has(entry.subject_id)) {
        results.push({
          success: false,
          subject_id: entry.subject_id,
          subject_name: subjectName,
          error: 'Subject already configured for this section',
        });
        continue;
      }

      toInsert.push({
        section_id,
        academic_year_id,
        subject_id: entry.subject_id,
        periods_per_week: entry.periods_per_week ?? 4,
        is_mandatory: entry.is_mandatory ?? true,
        is_active: true,
        created_by: user.id,
      });

      results.push({
        success: true,
        subject_id: entry.subject_id,
        subject_name: subjectName,
      });
    }

    if (toInsert.length > 0) {
      const { error: insertError } = await (supabase as any)
        .from('section_subjects')
        .insert(toInsert);

      if (insertError) {
        console.error('Error inserting section subjects:', insertError);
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
        total: subjects.length,
        succeeded: successCount,
        failed: failureCount,
      },
      results,
    });
  } catch (error) {
    console.error('Error in POST /api/section-subjects/bulk:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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
      'delete',
      undefined,
      supabase
    );

    if (!permissionCheck.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { section_id, academic_year_id, subject_ids } = body as {
      section_id: string;
      academic_year_id: string;
      subject_ids: string[];
    };

    if (!section_id || !academic_year_id) {
      return NextResponse.json(
        { error: 'section_id and academic_year_id are required' },
        { status: 400 }
      );
    }

    if (!subject_ids || !Array.isArray(subject_ids) || subject_ids.length === 0) {
      return NextResponse.json(
        { error: 'subject_ids array is required and must not be empty' },
        { status: 400 }
      );
    }

    const { data: teacherAssignments } = await (supabase as any)
      .from('subject_teachers')
      .select('subject_id')
      .eq('section_id', section_id)
      .eq('academic_year_id', academic_year_id)
      .eq('is_active', true)
      .in('subject_id', subject_ids);

    const assignedSubjectIds = new Set(
      (teacherAssignments || []).map((t: any) => t.subject_id)
    );

    const blockedSubjects = subject_ids.filter((id) => assignedSubjectIds.has(id));
    const deletableSubjects = subject_ids.filter((id) => !assignedSubjectIds.has(id));

    if (deletableSubjects.length > 0) {
      const { error } = await (supabase as any)
        .from('section_subjects')
        .delete()
        .eq('section_id', section_id)
        .eq('academic_year_id', academic_year_id)
        .in('subject_id', deletableSubjects);

      if (error) {
        console.error('Error deleting section subjects:', error);
        return NextResponse.json(
          { error: 'Failed to delete section subjects' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: blockedSubjects.length === 0,
      summary: {
        total: subject_ids.length,
        deleted: deletableSubjects.length,
        blocked: blockedSubjects.length,
      },
      blocked_subjects: blockedSubjects,
      message:
        blockedSubjects.length > 0
          ? 'Some subjects could not be deleted because they have teacher assignments'
          : 'All subjects removed successfully',
    });
  } catch (error) {
    console.error('Error in DELETE /api/section-subjects/bulk:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
