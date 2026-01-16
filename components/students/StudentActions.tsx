'use client';

import { Eye, Pencil, Trash2, Download, Printer, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { StudentWithCurrentEnrollment } from '@/lib/types/students';

type ActionType = 'view' | 'update' | 'delete' | 'export' | 'print' | 'archive';

interface ActionConfig {
  key: ActionType;
  icon: React.ElementType;
  label: string;
  variant: 'default' | 'outline' | 'ghost' | 'destructive';
}

const actionConfigs: ActionConfig[] = [
  { key: 'view', icon: Eye, label: 'View', variant: 'ghost' },
  { key: 'update', icon: Pencil, label: 'Edit', variant: 'ghost' },
  { key: 'delete', icon: Trash2, label: 'Delete', variant: 'ghost' },
  { key: 'export', icon: Download, label: 'Export', variant: 'ghost' },
  { key: 'print', icon: Printer, label: 'Print', variant: 'ghost' },
  { key: 'archive', icon: Archive, label: 'Archive', variant: 'ghost' },
];

interface StudentActionsProps {
  student: StudentWithCurrentEnrollment;
  permissions: Record<string, unknown> | null;
  onView?: (student: StudentWithCurrentEnrollment) => void;
  onEdit?: (student: StudentWithCurrentEnrollment) => void;
  onDelete?: (student: StudentWithCurrentEnrollment) => void;
  onExport?: (student: StudentWithCurrentEnrollment) => void;
  onPrint?: (student: StudentWithCurrentEnrollment) => void;
  onArchive?: (student: StudentWithCurrentEnrollment) => void;
  variant?: 'icons' | 'buttons';
  showLabels?: boolean;
}

export function StudentActions({
  student,
  permissions,
  onView,
  onEdit,
  onDelete,
  onExport,
  onPrint,
  onArchive,
  variant = 'icons',
  showLabels = false,
}: StudentActionsProps) {
  const hasPermission = (action: string) => {
    return permissions && permissions[action] !== undefined;
  };

  const handlers: Record<ActionType, ((s: StudentWithCurrentEnrollment) => void) | undefined> = {
    view: onView,
    update: onEdit,
    delete: onDelete,
    export: onExport,
    print: onPrint,
    archive: onArchive,
  };

  const visibleActions = actionConfigs.filter((config) => {
    if (!hasPermission(config.key)) return false;
    if (!handlers[config.key]) return false;
    return true;
  });

  if (visibleActions.length === 0) return null;

  if (variant === 'buttons') {
    return (
      <div className="flex gap-2">
        {visibleActions.map(({ key, icon: Icon, label, variant: btnVariant }) => (
          <Button
            key={key}
            variant={key === 'delete' ? 'destructive' : 'outline'}
            size="sm"
            onClick={() => handlers[key]?.(student)}
            className="flex-1"
          >
            <Icon className="h-4 w-4 mr-1" />
            {label}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="flex items-center gap-1">
        {visibleActions.map(({ key, icon: Icon, label }) => (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 ${key === 'delete' ? 'text-destructive hover:text-destructive hover:bg-destructive/10' : ''}`}
                onClick={() => handlers[key]?.(student)}
              >
                <Icon className="h-4 w-4" />
                <span className="sr-only">{label}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
