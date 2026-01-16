'use client';

import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { StudentWithCurrentEnrollment } from '@/lib/types/students';

interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  students: StudentWithCurrentEnrollment[];
  onConfirm: () => void;
  isDeleting?: boolean;
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  students,
  onConfirm,
  isDeleting = false,
}: DeleteConfirmDialogProps) {
  const isBulk = students.length > 1;
  const title = isBulk ? `Delete ${students.length} Students` : 'Delete Student';

  const getStudentNames = () => {
    if (students.length === 0) return '';
    if (students.length === 1) {
      const s = students[0];
      return `${s.first_name || ''} ${s.middle_name || ''} ${s.last_name || ''}`.trim();
    }
    if (students.length <= 3) {
      return students
        .map((s) => `${s.first_name || ''} ${s.last_name || ''}`.trim())
        .join(', ');
    }
    const shown = students
      .slice(0, 2)
      .map((s) => `${s.first_name || ''} ${s.last_name || ''}`.trim())
      .join(', ');
    return `${shown}, and ${students.length - 2} more`;
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <AlertDialogTitle>{title}</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="pt-4 space-y-3">
            <p>
              Are you sure you want to delete{' '}
              {isBulk ? 'these students' : 'this student'}?
            </p>
            <div className="bg-muted rounded-md p-3">
              <p className="text-sm font-medium text-foreground">
                {getStudentNames()}
              </p>
            </div>
            <p className="text-sm">
              This action can be undone. The record will be archived and can be restored later if needed.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? 'Deleting...' : isBulk ? `Delete ${students.length} Students` : 'Delete Student'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
