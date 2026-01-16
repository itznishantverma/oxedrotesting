import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkModuleAccess } from '@/lib/permissions/resolver';
import { fetchUserRoles } from '@/lib/permissions/db';
import { buildUserContext } from '@/lib/permissions/user-context';
import type { ModuleCode, Role, UserContext } from '@/lib/permissions/types';

export const dynamic = 'force-dynamic';

const ALL_MODULES: ModuleCode[] = [
  'STUDENTS', 'TEACHERS', 'KIDS', 'FEES', 'ATTENDANCE', 'EXAMS',
  'LIBRARY', 'ACCOUNTING', 'TIMETABLE', 'REPORTS', 'SETTINGS',
  'ADMISSIONS', 'TRANSPORT', 'NOTIFICATIONS', 'USERS', 'STAFF'
];

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const authHeader = request.headers.get('authorization');
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: authHeader ? { authorization: authHeader } : {},
      },
    });

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    const [roles, userContext] = await Promise.all([
      fetchUserRoles(userId),
      buildUserContext(userId)
    ]);

    const isSuperAdmin = roles.some(role => role.code === 'SUPERADMIN');

    let moduleAccess: Record<ModuleCode, boolean>;
    if (isSuperAdmin) {
      moduleAccess = {} as Record<ModuleCode, boolean>;
      ALL_MODULES.forEach(code => {
        moduleAccess[code] = true;
      });
    } else {
      moduleAccess = await checkModuleAccess(userId, ALL_MODULES, undefined, roles);
    }

    const rolesSummary = roles.map((r: Role) => ({
      id: r.id,
      code: r.code,
      name: r.name
    }));

    return NextResponse.json({
      user_id: userId,
      roles: rolesSummary,
      is_superadmin: isSuperAdmin,
      module_access: moduleAccess,
      context_summary: {
        has_assigned_classes: !!(userContext.assigned_classes && userContext.assigned_classes.length > 0),
        has_assigned_sections: !!(userContext.assigned_sections && userContext.assigned_sections.length > 0),
        has_children: !!(userContext.children && userContext.children.length > 0),
        has_mentees: !!(userContext.mentees && userContext.mentees.length > 0),
      },
      cache_version: '1.0',
      timestamp: Date.now()
    });
  } catch (error) {
    console.error('Error in permissions init:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
