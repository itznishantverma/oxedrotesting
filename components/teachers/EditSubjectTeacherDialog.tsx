'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { SubjectTeacherWithDetails } from '@/lib/types/teachers';

interface EditSubjectTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignment: SubjectTeacherWithDetails;
  onSuccess: () => void;
}

export function EditSubjectTeacherDialog({
  open,
  onOpenChange,
  assignment,
  onSuccess,
}: EditSubjectTeacherDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [periodsPerWeek, setPeriodsPerWeek] = useState<number | undefined>(
    assignment.periods_per_week ?? undefined
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const updates: Record<string, any> = {};

      if (periodsPerWeek !== assignment.periods_per_week) {
        updates.periods_per_week = periodsPerWeek ?? null;
      }

      if (Object.keys(updates).length === 0) {
        toast({
          title: 'No Changes',
          description: 'No changes were made.',
        });
        onOpenChange(false);
        return;
      }

      const response = await fetch(`/api/subject-teachers/${assignment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update assignment');
      }

      toast({
        title: 'Success',
        description: 'Assignment updated successfully',
      });
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update assignment',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const subjectName = assignment.subjects?.subject_name || '';
  const subjectCode = assignment.subjects?.subject_code || '';
  const className = assignment.academic_sections?.academic_classes?.class_name || '';
  const sectionName = assignment.academic_sections?.section_name || '';
  const yearName = assignment.academic_years?.year_name || '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Subject Assignment</DialogTitle>
          <DialogDescription>
            Update the assignment for {subjectName} ({subjectCode})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-lg text-sm">
            <div className="font-medium">{subjectName} ({subjectCode})</div>
            <div className="text-muted-foreground">{className} - {sectionName}</div>
            <div className="text-muted-foreground">{yearName}</div>
            <div className="text-muted-foreground mt-1">
              Assigned: {new Date(assignment.assigned_date).toLocaleDateString()}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="periods_per_week">Periods Per Week</Label>
            <Input
              id="periods_per_week"
              type="number"
              min="1"
              max="20"
              value={periodsPerWeek ?? ''}
              onChange={(e) => setPeriodsPerWeek(parseInt(e.target.value) || undefined)}
              placeholder="Optional"
            />
            <p className="text-xs text-muted-foreground">
              Number of periods per week this subject is taught.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
