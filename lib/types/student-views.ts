export type ViewMode = 'table' | 'grid' | 'list' | 'compact';

export const VIEW_MODE_STORAGE_KEY = 'students-view-mode';

export const DEFAULT_VIEW_MODE: ViewMode = 'table';

export interface StudentViewProps {
  students: StudentWithCurrentEnrollment[];
  selectedIds: Set<string>;
  onSelectStudent: (id: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  permissions: Record<string, unknown> | null;
  onDelete: (student: StudentWithCurrentEnrollment) => void;
}

import { StudentWithCurrentEnrollment } from './students';
