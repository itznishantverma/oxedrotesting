'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Loader2, Users, BookOpen, Calendar, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  TeacherWithDetails,
  ClassTeacherWithDetails,
  SubjectTeacherWithDetails,
} from '@/lib/types/teachers';
import { AssignClassTeacherDialog } from './AssignClassTeacherDialog';
import { AssignSubjectTeacherDialog } from './AssignSubjectTeacherDialog';
import { EditClassTeacherDialog } from './EditClassTeacherDialog';
import { EditSubjectTeacherDialog } from './EditSubjectTeacherDialog';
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

interface TeacherAssignmentsTabProps {
  teacher: TeacherWithDetails;
  canUpdate?: boolean;
}

export function TeacherAssignmentsTab({ teacher, canUpdate = false }: TeacherAssignmentsTabProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [classAssignments, setClassAssignments] = useState<ClassTeacherWithDetails[]>([]);
  const [subjectAssignments, setSubjectAssignments] = useState<SubjectTeacherWithDetails[]>([]);
  const [showAssignClassDialog, setShowAssignClassDialog] = useState(false);
  const [showAssignSubjectDialog, setShowAssignSubjectDialog] = useState(false);
  const [editingClassAssignment, setEditingClassAssignment] = useState<ClassTeacherWithDetails | null>(null);
  const [editingSubjectAssignment, setEditingSubjectAssignment] = useState<SubjectTeacherWithDetails | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'class' | 'subject' | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAssignments = useCallback(async () => {
    try {
      setLoading(true);
      const [classRes, subjectRes] = await Promise.all([
        fetch(`/api/class-teachers?teacher_id=${teacher.id}`),
        fetch(`/api/subject-teachers?teacher_id=${teacher.id}`),
      ]);

      if (classRes.ok) {
        const classData = await classRes.json();
        setClassAssignments(classData.data || []);
      }

      if (subjectRes.ok) {
        const subjectData = await subjectRes.json();
        setSubjectAssignments(subjectData.data || []);
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
    } finally {
      setLoading(false);
    }
  }, [teacher.id]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  const handleDeleteConfirm = async () => {
    if (!deleteConfirmId || !deleteType) return;

    setIsDeleting(true);
    try {
      const endpoint = deleteType === 'class' ? 'class-teachers' : 'subject-teachers';
      const response = await fetch(`/api/${endpoint}/${deleteConfirmId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Assignment removed successfully',
        });
        fetchAssignments();
      } else {
        const result = await response.json();
        throw new Error(result.error || 'Failed to remove assignment');
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to remove assignment',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
      setDeleteConfirmId(null);
      setDeleteType(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5" />
            Class Teacher Assignments
          </CardTitle>
          {canUpdate && (
            <Button size="sm" onClick={() => setShowAssignClassDialog(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Assign Class
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {classAssignments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>No class teacher assignments</p>
            </div>
          ) : (
            <div className="space-y-3">
              {classAssignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between p-4 border rounded-lg bg-slate-50/50"
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="font-medium">
                        {assignment.academic_sections?.academic_classes?.class_name} -{' '}
                        {assignment.academic_sections?.section_name}
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                        <Calendar className="h-3 w-3" />
                        {assignment.academic_years?.year_name}
                        <span className="text-xs">|</span>
                        Assigned: {formatDate(assignment.assigned_date)}
                      </div>
                    </div>
                    {assignment.is_primary ? (
                      <Badge variant="default" className="bg-blue-600">Primary</Badge>
                    ) : (
                      <Badge variant="secondary">Co-Teacher</Badge>
                    )}
                  </div>
                  {canUpdate && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingClassAssignment(assignment)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          setDeleteConfirmId(assignment.id);
                          setDeleteType('class');
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Subject Assignments
          </CardTitle>
          {canUpdate && (
            <Button size="sm" onClick={() => setShowAssignSubjectDialog(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Assign Subject
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {subjectAssignments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>No subject assignments</p>
            </div>
          ) : (
            <div className="space-y-3">
              {subjectAssignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between p-4 border rounded-lg bg-slate-50/50"
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="font-medium">
                        {assignment.subjects?.subject_name}
                        <span className="text-muted-foreground text-sm ml-2">
                          ({assignment.subjects?.subject_code})
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {assignment.academic_sections?.academic_classes?.class_name} -{' '}
                        {assignment.academic_sections?.section_name}
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                        <Calendar className="h-3 w-3" />
                        {assignment.academic_years?.year_name}
                        {assignment.periods_per_week && (
                          <>
                            <span className="text-xs">|</span>
                            {assignment.periods_per_week} periods/week
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {canUpdate && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingSubjectAssignment(assignment)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          setDeleteConfirmId(assignment.id);
                          setDeleteType('subject');
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AssignClassTeacherDialog
        open={showAssignClassDialog}
        onOpenChange={setShowAssignClassDialog}
        teacher={teacher}
        onSuccess={fetchAssignments}
      />

      <AssignSubjectTeacherDialog
        open={showAssignSubjectDialog}
        onOpenChange={setShowAssignSubjectDialog}
        teacher={teacher}
        onSuccess={fetchAssignments}
      />

      {editingClassAssignment && (
        <EditClassTeacherDialog
          open={!!editingClassAssignment}
          onOpenChange={(open) => !open && setEditingClassAssignment(null)}
          assignment={editingClassAssignment}
          onSuccess={fetchAssignments}
        />
      )}

      {editingSubjectAssignment && (
        <EditSubjectTeacherDialog
          open={!!editingSubjectAssignment}
          onOpenChange={(open) => !open && setEditingSubjectAssignment(null)}
          assignment={editingSubjectAssignment}
          onSuccess={fetchAssignments}
        />
      )}

      <AlertDialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Assignment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this assignment? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
