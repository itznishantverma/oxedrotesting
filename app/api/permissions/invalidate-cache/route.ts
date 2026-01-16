import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { invalidateUserPermissions, invalidateAllRolesCache, permissionCache } from '@/lib/permissions/cache';

export const dynamic = 'force-dynamic';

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

    let body: { user_id?: string; invalidate_all?: boolean } = {};
    try {
      body = await request.json();
    } catch {
    }

    if (body.invalidate_all) {
      permissionCache.clear();
      return NextResponse.json({
        success: true,
        message: 'All caches invalidated',
      });
    }

    const targetUserId = body.user_id || user.id;
    const invalidatedCount = invalidateUserPermissions(targetUserId);

    return NextResponse.json({
      success: true,
      message: 'Cache invalidated successfully',
      invalidated_entries: invalidatedCount,
    });
  } catch (error) {
    console.error('Error invalidating cache:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
