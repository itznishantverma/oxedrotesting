import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkModuleAccess } from '@/lib/permissions/resolver';
import type { ModuleCode } from '@/lib/permissions/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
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

    const searchParams = request.nextUrl.searchParams;
    const modulesParam = searchParams.get('modules');

    const moduleCodes = modulesParam
      ? (modulesParam.split(',') as ModuleCode[])
      : undefined;

    const userId = user.id;
    const accessMap = await checkModuleAccess(userId, moduleCodes, supabase);

    return NextResponse.json({
      user_id: userId,
      modules: accessMap,
    });
  } catch (error) {
    console.error('Error fetching module access:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
