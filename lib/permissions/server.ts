import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkPermission, getAllowedFields, getEffectiveScope } from './resolver';
import { buildUserContext } from './user-context';
import { applyScopeFilter, applyFieldFilter } from './filters';
import { logPermissionCheck } from './audit';
import type { ModuleCode, ActionCode, UserContext } from './types';

export async function getServerPermissions(userId: string, moduleCode: ModuleCode) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseServiceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY not configured');
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const userContext = await buildUserContext(userId);
  const result = await checkPermission(userId, moduleCode, 'view', userContext);

  return { result, userContext, supabase };
}

type RouteHandler = (
  request: NextRequest,
  context?: any
) => Promise<NextResponse> | NextResponse;

export function withPermission(
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  handler: RouteHandler
): RouteHandler {
  return async (request: NextRequest, context?: any) => {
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
      const userContext = await buildUserContext(userId);

      const permissionResult = await checkPermission(
        userId,
        moduleCode,
        actionCode,
        userContext
      );

      if (!permissionResult.allowed) {
        await logPermissionCheck(
          userId,
          moduleCode,
          actionCode,
          false,
          request.headers.get('x-forwarded-for') || undefined,
          request.headers.get('user-agent') || undefined
        );

        return NextResponse.json(
          {
            error: 'Forbidden',
            code: 'PERMISSION_DENIED',
            reason: permissionResult.reason,
          },
          { status: 403 }
        );
      }

      return handler(request, {
        ...context,
        userId,
        userContext,
        permissionResult,
      });
    } catch (error) {
      console.error('Error in withPermission middleware:', error);
      return NextResponse.json(
        { error: 'Internal server error', code: 'INTERNAL_ERROR' },
        { status: 500 }
      );
    }
  };
}

export function requirePermission(moduleCode: ModuleCode, actionCode: ActionCode) {
  return withPermission(moduleCode, actionCode, async () => {
    return NextResponse.json({ success: true });
  });
}

export function requireAnyPermission(
  permissions: Array<{ module: ModuleCode; action: ActionCode }>
) {
  return async (request: NextRequest, handler: RouteHandler) => {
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
      const userContext = await buildUserContext(userId);

      let hasPermission = false;

      for (const perm of permissions) {
        const result = await checkPermission(
          userId,
          perm.module,
          perm.action,
          userContext
        );
        if (result.allowed) {
          hasPermission = true;
          break;
        }
      }

      if (!hasPermission) {
        return NextResponse.json(
          {
            error: 'Forbidden',
            code: 'PERMISSION_DENIED',
            reason: 'User does not have any of the required permissions',
          },
          { status: 403 }
        );
      }

      return handler(request, { userId, userContext });
    } catch (error) {
      console.error('Error in requireAnyPermission middleware:', error);
      return NextResponse.json(
        { error: 'Internal server error', code: 'INTERNAL_ERROR' },
        { status: 500 }
      );
    }
  };
}

export async function applyPermissionFilters(
  query: any,
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  userContext?: UserContext
) {
  const context = userContext || (await buildUserContext(userId));
  const scope = await getEffectiveScope(userId, moduleCode, actionCode, context);

  if (!scope) {
    return query.eq('id', 'impossible-match-000');
  }

  return applyScopeFilter(query, scope, context);
}

export async function filterResponseFields<T extends Record<string, any>>(
  data: T | T[],
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode
): Promise<T | T[]> {
  const fields = await getAllowedFields(userId, moduleCode, actionCode);
  return applyFieldFilter(data, fields);
}

export async function validatePermission(
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  resource?: Record<string, any>
): Promise<{ valid: boolean; reason: string }> {
  const userContext = await buildUserContext(userId);
  const result = await checkPermission(userId, moduleCode, actionCode, userContext);

  if (!result.allowed) {
    return {
      valid: false,
      reason: result.reason,
    };
  }

  return {
    valid: true,
    reason: 'Permission granted',
  };
}

export async function enforceFieldPermissions<T extends Record<string, any>>(
  payload: T,
  userId: string,
  moduleCode: ModuleCode,
  actionCode: ActionCode
): Promise<{ valid: boolean; errors: string[] }> {
  const allowedFields = await getAllowedFields(userId, moduleCode, actionCode);

  if (allowedFields.includes('*')) {
    return { valid: true, errors: [] };
  }

  const errors: string[] = [];
  const payloadFields = Object.keys(payload);

  for (const field of payloadFields) {
    const isAllowed = allowedFields.some(
      (af) => af === field || af.endsWith(`.${field}`)
    );

    if (!isAllowed) {
      errors.push(`Field '${field}' is not allowed for this operation`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
