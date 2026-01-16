import { createClient } from '../supabase/server';
import type { PermissionAuditLog } from './types';

export async function logPermissionAudit(
  userId: string | null,
  action: PermissionAuditLog['action'],
  entityType: PermissionAuditLog['entity_type'],
  entityId: string | null,
  oldValue: Record<string, any> | null,
  newValue: Record<string, any> | null,
  ipAddress?: string | null,
  userAgent?: string | null
): Promise<void> {
  try {
    const supabase = createClient();
    await supabase.from('permission_audit_logs').insert({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      old_value: oldValue as any,
      new_value: newValue as any,
      ip_address: ipAddress,
      user_agent: userAgent,
    } as any);
  } catch (error) {
    console.error('Error logging audit:', error);
  }
}

export async function logPermissionCheck(
  userId: string,
  moduleCode: string,
  actionCode: string,
  allowed: boolean,
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  if (!allowed) {
    await logPermissionAudit(
      userId,
      'check_denied',
      'permission',
      null,
      null,
      {
        module_code: moduleCode,
        action_code: actionCode,
        result: 'denied',
      },
      ipAddress,
      userAgent
    );
  }
}
