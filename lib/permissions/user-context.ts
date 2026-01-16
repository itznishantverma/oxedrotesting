import { createClient } from '../supabase/server';
import { getCachedUserContext } from './cache';
import { fetchTeacherId, fetchParentId } from './db';
import type { UserContext } from './types';

export async function buildUserContext(userId: string): Promise<UserContext> {
  return getCachedUserContext(userId, async () => {
    const context: UserContext = {
      user_id: userId,
    };

    try {
      const supabase = createClient();

      const [teacherId, parentId] = await Promise.all([
        fetchTeacherId(userId),
        fetchParentId(userId)
      ]);

      const fetchPromises: Promise<void>[] = [];

      if (teacherId) {
        fetchPromises.push(
          fetchTeacherAssignments(supabase, teacherId).then(assignments => {
            if (assignments.classes.length > 0) {
              context.assigned_classes = assignments.classes;
            }
            if (assignments.sections.length > 0) {
              context.assigned_sections = assignments.sections;
            }
            if (assignments.subjects.length > 0) {
              context.assigned_subjects = assignments.subjects;
            }
            if (assignments.classSections.length > 0) {
              context.assigned_class_sections = assignments.classSections;
            }
          })
        );

        fetchPromises.push(
          fetchTeacherProfile(supabase, teacherId).then(profile => {
            if (profile) {
              context.department_id = profile.department_id;
              context.branch_id = profile.branch_id;
              context.building_id = profile.building_id;
              context.grade_id = profile.grade_id;
              context.medium_id = profile.medium_id;
            }
          })
        );
      }

      if (parentId) {
        fetchPromises.push(
          fetchChildrenByParentId(supabase, parentId).then(children => {
            if (children.length > 0) {
              context.children = children;
            }
          })
        );
      }

      fetchPromises.push(
        fetchMaterializedAccess(supabase, userId).then(access => {
          if (access.classes.length > 0 && !context.assigned_classes) {
            context.assigned_classes = access.classes;
          }
          if (access.sections.length > 0 && !context.assigned_sections) {
            context.assigned_sections = access.sections;
          }
          if (access.students.length > 0 && !context.children) {
            context.children = access.students;
          }
        })
      );

      fetchPromises.push(
        fetchMentees(supabase, userId).then(mentees => {
          if (mentees.length > 0) {
            context.mentees = mentees;
          }
        })
      );

      await Promise.all(fetchPromises);
    } catch (error) {
      console.error('Error building user context:', error);
    }

    return context;
  });
}

interface TeacherAssignments {
  classes: string[];
  sections: string[];
  subjects: string[];
  classSections: Array<{ class_id: string; section_id: string }>;
}

async function fetchTeacherAssignments(
  supabase: any,
  teacherId: string
): Promise<TeacherAssignments> {
  try {
    const [classTeacherResult, subjectTeacherResult] = await Promise.all([
      supabase
        .from('class_teachers')
        .select('section_id, academic_sections!inner(class_id)')
        .eq('teacher_id', teacherId)
        .eq('is_active', true),
      supabase
        .from('subject_teachers')
        .select('section_id, subject_id, academic_sections!inner(class_id)')
        .eq('teacher_id', teacherId)
        .eq('is_active', true)
    ]);

    const classIds = new Set<string>();
    const sectionIds = new Set<string>();
    const subjectIds = new Set<string>();
    const classSectionMap = new Map<string, { class_id: string; section_id: string }>();

    if (classTeacherResult.data) {
      for (const a of classTeacherResult.data as any[]) {
        const classId = a.academic_sections?.class_id;
        if (classId) classIds.add(classId);
        if (a.section_id) {
          sectionIds.add(a.section_id);
          if (classId) {
            const key = `${classId}-${a.section_id}`;
            if (!classSectionMap.has(key)) {
              classSectionMap.set(key, { class_id: classId, section_id: a.section_id });
            }
          }
        }
      }
    }

    if (subjectTeacherResult.data) {
      for (const a of subjectTeacherResult.data as any[]) {
        const classId = a.academic_sections?.class_id;
        if (classId) classIds.add(classId);
        if (a.section_id) {
          sectionIds.add(a.section_id);
          if (classId) {
            const key = `${classId}-${a.section_id}`;
            if (!classSectionMap.has(key)) {
              classSectionMap.set(key, { class_id: classId, section_id: a.section_id });
            }
          }
        }
        if (a.subject_id) subjectIds.add(a.subject_id);
      }
    }

    return {
      classes: Array.from(classIds),
      sections: Array.from(sectionIds),
      subjects: Array.from(subjectIds),
      classSections: Array.from(classSectionMap.values())
    };
  } catch (error) {
    console.error('Error fetching teacher assignments:', error);
    return { classes: [], sections: [], subjects: [], classSections: [] };
  }
}

interface UserProfileData {
  department_id?: string;
  branch_id?: string;
  building_id?: string;
  grade_id?: string;
  medium_id?: string;
}

async function fetchTeacherProfile(
  supabase: any,
  teacherId: string
): Promise<UserProfileData | null> {
  try {
    const { data, error } = await supabase
      .from('teachers')
      .select('department')
      .eq('id', teacherId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      department_id: data.department || undefined
    };
  } catch (error) {
    console.error('Error fetching teacher profile:', error);
    return null;
  }
}

async function fetchChildrenByParentId(
  supabase: any,
  parentId: string
): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('student_parents')
      .select('student_id')
      .eq('parent_id', parentId);

    if (error || !data) return [];
    return data.map((l: any) => l.student_id);
  } catch (error) {
    console.error('Error fetching children:', error);
    return [];
  }
}

async function fetchMaterializedAccess(
  supabase: any,
  userId: string
): Promise<{ classes: string[]; sections: string[]; students: string[] }> {
  try {
    const [classResult, sectionResult, studentResult] = await Promise.all([
      supabase
        .from('user_class_access')
        .select('class_id')
        .eq('user_id', userId),
      supabase
        .from('user_section_access')
        .select('section_id')
        .eq('user_id', userId),
      supabase
        .from('user_student_access')
        .select('student_id')
        .eq('user_id', userId)
        .eq('access_type', 'child')
    ]);

    return {
      classes: classResult.data?.map((r: any) => r.class_id) || [],
      sections: sectionResult.data?.map((r: any) => r.section_id) || [],
      students: studentResult.data?.map((r: any) => r.student_id) || []
    };
  } catch (error) {
    console.error('Error fetching materialized access:', error);
    return { classes: [], sections: [], students: [] };
  }
}

async function fetchMentees(supabase: any, userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('user_student_access')
      .select('student_id')
      .eq('user_id', userId)
      .eq('access_type', 'mentee');

    if (error || !data) return [];
    return data.map((r: any) => r.student_id);
  } catch (error) {
    console.error('Error fetching mentees:', error);
    return [];
  }
}

export async function getUserDepartment(userId: string): Promise<string | null> {
  const context = await buildUserContext(userId);
  return context.department_id || null;
}

export async function getUserBranch(userId: string): Promise<string | null> {
  const context = await buildUserContext(userId);
  return context.branch_id || null;
}

export async function getUserBuilding(userId: string): Promise<string | null> {
  const context = await buildUserContext(userId);
  return context.building_id || null;
}

export async function getUserGrade(userId: string): Promise<string | null> {
  const context = await buildUserContext(userId);
  return context.grade_id || null;
}

export async function getUserMedium(userId: string): Promise<string | null> {
  const context = await buildUserContext(userId);
  return context.medium_id || null;
}

export async function getAccessibleStudentIds(userId: string): Promise<string[]> {
  const context = await buildUserContext(userId);
  return context.children || [];
}

export async function getAccessibleSectionIds(userId: string): Promise<string[]> {
  const context = await buildUserContext(userId);
  return context.assigned_sections || [];
}

export async function getAccessibleClassIds(userId: string): Promise<string[]> {
  const context = await buildUserContext(userId);
  return context.assigned_classes || [];
}

export async function hasStudentAccess(userId: string, studentId: string): Promise<boolean> {
  const context = await buildUserContext(userId);
  return context.children?.includes(studentId) || context.mentees?.includes(studentId) || false;
}

export async function hasSectionAccess(userId: string, sectionId: string): Promise<boolean> {
  const context = await buildUserContext(userId);
  return context.assigned_sections?.includes(sectionId) || false;
}
