'use client';

import { Eye, Pencil, Trash2, MoreHorizontal, UserPlus, Users, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TeacherWithDetails } from '@/lib/types/teachers';

interface TeacherActionsProps {
  teacher: TeacherWithDetails;
  permissions: Record<string, unknown> | null;
  onView?: (teacher: TeacherWithDetails) => void;
  onEdit?: (teacher: TeacherWithDetails) => void;
  onDelete?: (teacher: TeacherWithDetails) => void;
  onCreateAccount?: (teacher: TeacherWithDetails) => void;
  onAssignClass?: (teacher: TeacherWithDetails) => void;
  onAssignSubject?: (teacher: TeacherWithDetails) => void;
  variant?: 'icons' | 'dropdown';
}

export function TeacherActions({
  teacher,
  permissions,
  onView,
  onEdit,
  onDelete,
  onCreateAccount,
  onAssignClass,
  onAssignSubject,
  variant = 'dropdown',
}: TeacherActionsProps) {
  const hasAccount = !!teacher.user_id;

  if (variant === 'icons') {
    return (
      <div className="flex items-center gap-1">
        {onView && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onView(teacher)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </Button>
        )}
        {onEdit && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(teacher)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" title="More actions">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onAssignClass && (
              <DropdownMenuItem onClick={() => onAssignClass(teacher)}>
                <Users className="mr-2 h-4 w-4" />
                Assign as Class Teacher
              </DropdownMenuItem>
            )}
            {onAssignSubject && (
              <DropdownMenuItem onClick={() => onAssignSubject(teacher)}>
                <BookOpen className="mr-2 h-4 w-4" />
                Assign Subject
              </DropdownMenuItem>
            )}
            {onDelete && (
              <>
                {(onAssignClass || onAssignSubject) && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onClick={() => onDelete(teacher)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {onView && (
          <DropdownMenuItem onClick={() => onView(teacher)}>
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </DropdownMenuItem>
        )}
        {onEdit && (
          <DropdownMenuItem onClick={() => onEdit(teacher)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
        )}
        {onCreateAccount && !hasAccount && (
          <DropdownMenuItem onClick={() => onCreateAccount(teacher)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Create Account
          </DropdownMenuItem>
        )}
        {(onAssignClass || onAssignSubject) && <DropdownMenuSeparator />}
        {onAssignClass && (
          <DropdownMenuItem onClick={() => onAssignClass(teacher)}>
            <Users className="mr-2 h-4 w-4" />
            Assign as Class Teacher
          </DropdownMenuItem>
        )}
        {onAssignSubject && (
          <DropdownMenuItem onClick={() => onAssignSubject(teacher)}>
            <BookOpen className="mr-2 h-4 w-4" />
            Assign Subject
          </DropdownMenuItem>
        )}
        {onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(teacher)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
