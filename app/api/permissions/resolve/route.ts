import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveUserPermissions } from '@/lib/permissions/resolver';
import { buildUserContext } from '@/lib/permissions/user-context';
import type { ModuleCode } from '@/lib/permissions/types';
import { z } from 'zod';

const resolveSchema = z.object({
  module_code: z.string(),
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
    const validation = resolveSchema.safeParse(body);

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

    const { module_code } = validation.data;
    const userId = user.id;

    const userContext = await buildUserContext(userId);
    const permissions = await resolveUserPermissions(
      userId,
      module_code as ModuleCode,
      userContext,
      supabase
    );

    return NextResponse.json({
      module_code,
      user_context: userContext,
      permissions,
    });
  } catch (error) {
    console.error('Error resolving permissions:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
