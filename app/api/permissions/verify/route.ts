import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkPermission } from '@/lib/permissions/resolver';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const token = authHeader.replace('Bearer ', '');

    const isServiceRole = token === serviceRoleKey;

    if (!isServiceRole) {
      return NextResponse.json(
        { error: 'This endpoint requires service role authentication' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { user_id, module_code, action_code, resource_context } = body;

    if (!user_id || !module_code || !action_code) {
      return NextResponse.json(
        { error: 'user_id, module_code, and action_code are required' },
        { status: 400 }
      );
    }

    const supabase = createClient();

    const permissionCheck = await checkPermission(
      user_id,
      module_code,
      action_code,
      resource_context,
      supabase
    );

    return NextResponse.json({
      allowed: permissionCheck.allowed,
      scope: permissionCheck.scope,
      fields: permissionCheck.fields,
      reason: permissionCheck.allowed ? 'Permission granted' : 'Permission denied',
    });
  } catch (error: any) {
    console.error('Error verifying permission:', error);
    return NextResponse.json(
      { error: 'Failed to verify permission' },
      { status: 500 }
    );
  }
}
