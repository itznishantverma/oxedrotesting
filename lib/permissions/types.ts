export type ScopeCode =
  | 'none'
  | 'own'
  | 'child'
  | 'student'
  | 'class_section'
  | 'class'
  | 'class_subject'
  | 'section'
  | 'subject'
  | 'grade'
  | 'medium'
  | 'building'
  | 'department'
  | 'branch'
  | 'all';

export type ActionCode =
  | 'view'
  | 'create'
  | 'update'
  | 'delete'
  | 'export'
  | 'import'
  | 'approve'
  | 'reject'
  | 'publish'
  | 'archive'
  | 'restore'
  | 'print';

export type ModuleCode =
  | 'STUDENTS'
  | 'TEACHERS'
  | 'KIDS'
  | 'FEES'
  | 'ATTENDANCE'
  | 'EXAMS'
  | 'LIBRARY'
  | 'ACCOUNTING'
  | 'TIMETABLE'
  | 'REPORTS'
  | 'SETTINGS'
  | 'ADMISSIONS'
  | 'TRANSPORT'
  | 'NOTIFICATIONS'
  | 'USERS'
  | 'STAFF';

export type RoleCode =
  | 'SUPERADMIN'
  | 'ADMIN'
  | 'TEACHER'
  | 'STUDENT'
  | 'PARENT'
  | string;

export interface Scope {
  id: string;
  code: ScopeCode;
  display_name: string;
  description: string;
  rank: number;
  is_active: boolean;
  created_at: string;
}

export interface Action {
  id: string;
  code: ActionCode;
  display_name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface Module {
  id: string;
  code: ModuleCode;
  display_name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface Role {
  id: string;
  code: RoleCode | null;
  name: string;
  description: string | null;
  created_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role_id: string;
  created_at: string;
  created_by: string | null;
  role?: Role;
}

export interface ModuleTable {
  id: string;
  module_id: string;
  table_name: string;
  label: string;
  created_at: string;
}

export interface Permission {
  id: string;
  role_id: string;
  module_id: string;
  scope_id: string;
  action_id: string;
  fields: string[];
  created_at: string;
  updated_at: string;
  role?: Role;
  module?: Module;
  scope?: Scope;
  action?: Action;
}

export interface PermissionResolved {
  action: Action;
  scope: Scope;
  module: Module;
  fields: string[];
}

export interface PermissionsByAction {
  [actionCode: string]: {
    scope: Scope;
    fields: string[];
  };
}

export interface PermissionCheckResult {
  allowed: boolean;
  scope: Scope | null;
  fields: string[];
  reason: string;
}

export interface UserContext {
  user_id: string;
  assigned_classes?: string[];
  assigned_sections?: string[];
  assigned_subjects?: string[];
  assigned_class_sections?: Array<{ class_id: string; section_id: string }>;
  children?: string[];
  mentees?: string[];
  department_id?: string;
  branch_id?: string;
  building_id?: string;
  grade_id?: string;
  medium_id?: string;
}

export interface PermissionFilter {
  user_id: string;
  module_code: ModuleCode;
  action_code: ActionCode;
  scope: Scope;
  user_context: UserContext;
}

export interface PermissionAuditLog {
  id: string;
  user_id: string | null;
  action: 'create' | 'update' | 'delete' | 'assign' | 'revoke' | 'check_denied';
  entity_type: 'permission' | 'role' | 'user_role' | 'scope' | 'action' | 'module';
  entity_id: string | null;
  old_value: Record<string, any> | null;
  new_value: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  tags: string[];
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  entries: number;
}

export interface PermissionCheckRequest {
  module_code: ModuleCode;
  action_code: ActionCode;
  resource_id?: string;
}

export interface PermissionCheckResponse {
  allowed: boolean;
  scope_code: ScopeCode | null;
  scope_rank: number | null;
  fields: string[];
  reason: string;
}

export interface UserPermissionsResponse {
  user_id: string;
  roles: Role[];
  permissions: {
    [moduleCode: string]: PermissionsByAction;
  };
}

export interface ResolvedPermissions {
  [actionCode: string]: {
    scope: Scope;
    fields: Set<string>;
  };
}

export interface PermissionManagementRequest {
  role_id: string;
  module_id: string;
  scope_id: string;
  action_id: string;
  fields: string[];
}

export interface BulkPermissionRequest {
  role_id: string;
  permissions: Array<{
    module_id: string;
    scope_id: string;
    action_id: string;
    fields: string[];
  }>;
}

export interface UserRoleAssignmentRequest {
  user_id: string;
  role_ids: string[];
}

export interface PermissionCopyRequest {
  source_role_id: string;
  target_role_id: string;
  module_ids?: string[];
}

export interface ResourceAccessCheck {
  resource_id: string;
  resource_type: string;
  owner_id?: string;
  class_id?: string;
  section_id?: string;
  subject_id?: string;
  student_id?: string;
  department_id?: string;
  branch_id?: string;
  building_id?: string;
  grade_id?: string;
  medium_id?: string;
  created_by?: string;
}

export const SCOPE_RANKS: Record<ScopeCode, number> = {
  none: 0,
  own: 1,
  child: 2,
  student: 3,
  class_section: 4,
  class: 5,
  class_subject: 6,
  section: 7,
  subject: 8,
  grade: 9,
  medium: 10,
  building: 11,
  department: 12,
  branch: 13,
  all: 14,
};

export const SCOPE_DESCRIPTIONS: Record<ScopeCode, string> = {
  none: 'No access - explicit denial',
  own: 'Access only to own records',
  child: 'Access to own children records (parents)',
  student: 'Access to assigned students (mentors/counselors)',
  class_section: 'Access to specific class and section',
  class: 'Access to all sections in assigned classes',
  class_subject: 'Access to specific subject in assigned classes',
  section: 'Access to assigned sections across all classes',
  subject: 'Access to assigned subject across all classes',
  grade: 'Access to all classes in a grade level',
  medium: 'Access to all classes in a teaching medium',
  building: 'Access to all classes in a building',
  department: 'Access to all records in a department',
  branch: 'Access to all records in a branch/campus',
  all: 'Unrestricted access to all records',
};
