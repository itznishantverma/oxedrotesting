import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';
import { buildUserContext } from '@/lib/permissions/user-context';
import type { ModuleCode, ActionCode } from '@/lib/permissions/types';
import { z } from 'zod';

const checkSchema = z.object({
  module_code: z.string(),
  action_code: z.string(),
  resource_id: z.string().optional(),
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
    const validation = checkSchema.safeParse(body);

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

    const { module_code, action_code } = validation.data;
    const userId = user.id;

    const userContext = await buildUserContext(userId);
    const result = await checkPermission(
      userId,
      module_code as ModuleCode,
      action_code as ActionCode,
      userContext,
      supabase
    );

    return NextResponse.json({
      allowed: result.allowed,
      scope_code: result.scope?.code || null,
      scope_rank: result.scope?.rank || null,
      fields: result.fields,
      reason: result.reason,
    });
  } catch (error) {
    console.error('Error in permission check:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
