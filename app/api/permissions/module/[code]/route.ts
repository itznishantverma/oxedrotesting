import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveUserPermissions } from '@/lib/permissions/resolver';
import type { ModuleCode } from '@/lib/permissions/types';

export async function GET(
  request: NextRequest,
  { params }: { params: { code: string } }
) {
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

    const moduleCode = params.code as ModuleCode;
    const userId = user.id;

    const permissions = await resolveUserPermissions(userId, moduleCode, undefined, supabase);

    return NextResponse.json({
      module_code: moduleCode,
      permissions,
    });
  } catch (error) {
    console.error('Error fetching module permissions:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
