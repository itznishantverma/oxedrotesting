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
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { ClassTeacherWithDetails } from '@/lib/types/teachers';

interface EditClassTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignment: ClassTeacherWithDetails;
  onSuccess: () => void;
}

export function EditClassTeacherDialog({
  open,
  onOpenChange,
  assignment,
  onSuccess,
}: EditClassTeacherDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isPrimary, setIsPrimary] = useState(assignment.is_primary);
  const [endDate, setEndDate] = useState(assignment.end_date || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const updates: Record<string, any> = {};

      if (isPrimary !== assignment.is_primary) {
        updates.is_primary = isPrimary;
      }
      if (endDate !== (assignment.end_date || '')) {
        updates.end_date = endDate || null;
      }

      if (Object.keys(updates).length === 0) {
        toast({
          title: 'No Changes',
          description: 'No changes were made.',
        });
        onOpenChange(false);
        return;
      }

      const response = await fetch(`/api/class-teachers/${assignment.id}`, {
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

  const className = assignment.academic_sections?.academic_classes?.class_name || '';
  const sectionName = assignment.academic_sections?.section_name || '';
  const yearName = assignment.academic_years?.year_name || '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Class Teacher Assignment</DialogTitle>
          <DialogDescription>
            Update the assignment for {className} - {sectionName} ({yearName})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-lg text-sm">
            <div className="font-medium">{className} - {sectionName}</div>
            <div className="text-muted-foreground">{yearName}</div>
            <div className="text-muted-foreground mt-1">
              Assigned: {new Date(assignment.assigned_date).toLocaleDateString()}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_primary"
              checked={isPrimary}
              onCheckedChange={(checked) => setIsPrimary(checked as boolean)}
            />
            <Label htmlFor="is_primary" className="cursor-pointer">
              Primary class teacher
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="end_date">End Date (Optional)</Label>
            <Input
              id="end_date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Set an end date if this assignment has ended or will end on a specific date.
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
