import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { canAccessResource } from '@/lib/permissions/resolver';
import { buildUserContext } from '@/lib/permissions/user-context';
import type { ModuleCode, ActionCode } from '@/lib/permissions/types';
import { z } from 'zod';

const accessSchema = z.object({
  module_code: z.string(),
  action_code: z.string(),
  resource: z.object({
    owner_id: z.string().optional(),
    created_by: z.string().optional(),
    student_id: z.string().optional(),
    class_id: z.string().optional(),
    section_id: z.string().optional(),
    subject_id: z.string().optional(),
    department_id: z.string().optional(),
    branch_id: z.string().optional(),
    building_id: z.string().optional(),
    grade_id: z.string().optional(),
    medium_id: z.string().optional(),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = accessSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: 'Invalid request',
          code: 'VALIDATION_ERROR',
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    const { module_code, action_code, resource } = validation.data;
    const userId = user.id;

    const userContext = await buildUserContext(userId);
    const canAccess = await canAccessResource(
      userId,
      module_code as ModuleCode,
      action_code as ActionCode,
      resource,
      userContext,
      supabase
    );

    return NextResponse.json({
      can_access: canAccess,
      module_code,
      action_code,
      resource,
    });
  } catch (error) {
    console.error('Error checking resource access:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
