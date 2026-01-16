'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Search, Plus, Grid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  TeacherWithDetails,
  EMPLOYMENT_STATUS_OPTIONS,
  DESIGNATION_OPTIONS,
} from '@/lib/types/teachers';
import { useModulePermissions } from '@/hooks/usePermissions';
import { useToast } from '@/hooks/use-toast';
import { useEmploymentTypes, useTeachers } from '@/hooks/api';
import { useMutateCache } from '@/lib/swr';
import { useDataCache } from '@/contexts/DataCacheContext';
import { RefreshButton } from '@/components/common';
import { AddTeacherDialog } from './AddTeacherDialog';
import { TeacherTableView } from './views/TeacherTableView';
import { TeacherCardView } from './views/TeacherCardView';
import { DeleteTeacherDialog } from './DeleteTeacherDialog';
import { TeacherEditDialog } from './TeacherEditDialog';
import { AssignClassTeacherDialog } from './AssignClassTeacherDialog';
import { AssignSubjectTeacherDialog } from './AssignSubjectTeacherDialog';

type ViewMode = 'table' | 'card';

interface TeacherPermissionsData {
  canUpdate: boolean;
  viewFields: string[];
  updateFields: string[];
  isSuperAdmin?: boolean;
}

export function TeacherList() {
  const router = useRouter();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [filterEmploymentType, setFilterEmploymentType] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterDesignation, setFilterDesignation] = useState<string>('');
  const [teacherToDelete, setTeacherToDelete] = useState<TeacherWithDetails | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [teacherToEdit, setTeacherToEdit] = useState<TeacherWithDetails | null>(null);
  const [teacherEditPermissions, setTeacherEditPermissions] = useState<TeacherPermissionsData | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [loadingEditPermissions, setLoadingEditPermissions] = useState(false);
  const [teacherToAssignClass, setTeacherToAssignClass] = useState<TeacherWithDetails | null>(null);
  const [showAssignClassDialog, setShowAssignClassDialog] = useState(false);
  const [teacherToAssignSubject, setTeacherToAssignSubject] = useState<TeacherWithDetails | null>(null);
  const [showAssignSubjectDialog, setShowAssignSubjectDialog] = useState(false);
  const { permissions } = useModulePermissions('TEACHERS');
  const { updateCacheTimestamp } = useDataCache();

  const { employmentTypes } = useEmploymentTypes();
  const { mutateTeachers } = useMutateCache();
  const {
    teachers,
    pagination,
    isLoading: loading,
    isValidating,
  } = useTeachers({
    page,
    limit: 20,
    search: searchTerm || undefined,
    employment_type_id: filterEmploymentType || undefined,
    status: filterStatus || undefined,
    designation: filterDesignation || undefined,
  });
  const totalPages = pagination.totalPages;

  useEffect(() => {
    if (!loading && teachers.length > 0) {
      updateCacheTimestamp('teachers');
    }
  }, [loading, teachers.length, updateCacheTimestamp]);

  const handleRefreshComplete = () => {
    updateCacheTimestamp('teachers');
  };

  const hasPermission = (action: string) => {
    return permissions && permissions[action] !== undefined;
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handleView = (teacher: TeacherWithDetails) => {
    router.push(`/dashboard/teachers/${teacher.id}`);
  };

  const handleEdit = async (teacher: TeacherWithDetails) => {
    setTeacherToEdit(teacher);
    setLoadingEditPermissions(true);
    setShowEditDialog(true);

    try {
      const response = await fetch(`/api/teachers/${teacher.id}`);
      const result = await response.json();

      if (response.ok && result.data) {
        const viewFields = result.permissions?.viewFields || ['*'];
        const updateFields = result.permissions?.updateFields || ['*'];

        setTeacherEditPermissions({
          canUpdate: hasPermission('update') || false,
          viewFields,
          updateFields,
          isSuperAdmin: result.permissions?.isSuperAdmin || false,
        });
        setTeacherToEdit(result.data);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to load teacher details',
          variant: 'destructive',
        });
        setShowEditDialog(false);
      }
    } catch (error) {
      console.error('Error fetching teacher for edit:', error);
      toast({
        title: 'Error',
        description: 'Failed to load teacher details',
        variant: 'destructive',
      });
      setShowEditDialog(false);
    } finally {
      setLoadingEditPermissions(false);
    }
  };

  const handleDelete = (teacher: TeacherWithDetails) => {
    setTeacherToDelete(teacher);
    setShowDeleteDialog(true);
  };

  const handleAssignClass = (teacher: TeacherWithDetails) => {
    setTeacherToAssignClass(teacher);
    setShowAssignClassDialog(true);
  };

  const handleAssignSubject = (teacher: TeacherWithDetails) => {
    setTeacherToAssignSubject(teacher);
    setShowAssignSubjectDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!teacherToDelete) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/teachers/${teacherToDelete.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        mutateTeachers();
      } else {
        const result = await response.json();
        console.error('Error deleting teacher:', result.error);
      }
    } catch (error) {
      console.error('Error deleting teacher:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
      setTeacherToDelete(null);
    }
  };

  const clearFilters = () => {
    setFilterEmploymentType('');
    setFilterStatus('');
    setFilterDesignation('');
    setSearchTerm('');
    setPage(1);
  };

  const hasActiveFilters = filterEmploymentType || filterStatus || filterDesignation || searchTerm;

  if (loading && teachers.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading teachers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Teachers</h2>
          <p className="text-muted-foreground">
            Manage teacher records and assignments
          </p>
        </div>
        <div className="flex items-center gap-3">
          <RefreshButton
            module="teachers"
            onRefresh={handleRefreshComplete}
            variant="outline"
          />
          {hasPermission('create') && (
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Teacher
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, employee ID, email..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={filterEmploymentType} onValueChange={setFilterEmploymentType}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Employment Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {employmentTypes.map((type) => (
              <SelectItem key={type.id} value={type.id}>
                {type.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {EMPLOYMENT_STATUS_OPTIONS.map((status) => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterDesignation} onValueChange={setFilterDesignation}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Designation" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Designations</SelectItem>
            {DESIGNATION_OPTIONS.map((des) => (
              <SelectItem key={des.value} value={des.value}>
                {des.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            Clear Filters
          </Button>
        )}

        {isValidating && !loading && (
          <span className="text-xs text-muted-foreground">Updating...</span>
        )}

        <div className="flex gap-1 border rounded-md p-1">
          <Button
            variant={viewMode === 'table' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setViewMode('table')}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'card' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setViewMode('card')}
          >
            <Grid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {teachers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No teachers found</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              {hasActiveFilters
                ? 'Try adjusting your filters'
                : 'Get started by adding your first teacher'}
            </p>
            {hasPermission('create') && !hasActiveFilters && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add First Teacher
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {viewMode === 'table' ? (
            <TeacherTableView
              teachers={teachers}
              permissions={permissions}
              onView={hasPermission('view') ? handleView : undefined}
              onEdit={hasPermission('update') ? handleEdit : undefined}
              onDelete={hasPermission('delete') ? handleDelete : undefined}
              onAssignClass={hasPermission('update') ? handleAssignClass : undefined}
              onAssignSubject={hasPermission('update') ? handleAssignSubject : undefined}
            />
          ) : (
            <TeacherCardView
              teachers={teachers}
              permissions={permissions}
              onView={hasPermission('view') ? handleView : undefined}
              onEdit={hasPermission('update') ? handleEdit : undefined}
              onDelete={hasPermission('delete') ? handleDelete : undefined}
              onAssignClass={hasPermission('update') ? handleAssignClass : undefined}
              onAssignSubject={hasPermission('update') ? handleAssignSubject : undefined}
            />
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      <DeleteTeacherDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        teacher={teacherToDelete}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

      <AddTeacherDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={mutateTeachers}
      />

      {teacherToEdit && teacherEditPermissions && (
        <TeacherEditDialog
          open={showEditDialog}
          onOpenChange={(open) => {
            setShowEditDialog(open);
            if (!open) {
              setTeacherToEdit(null);
              setTeacherEditPermissions(null);
            }
          }}
          teacher={teacherToEdit}
          permissions={teacherEditPermissions}
          onSuccess={mutateTeachers}
        />
      )}

      {teacherToAssignClass && (
        <AssignClassTeacherDialog
          open={showAssignClassDialog}
          onOpenChange={(open) => {
            setShowAssignClassDialog(open);
            if (!open) setTeacherToAssignClass(null);
          }}
          teacher={teacherToAssignClass}
          onSuccess={mutateTeachers}
        />
      )}

      {teacherToAssignSubject && (
        <AssignSubjectTeacherDialog
          open={showAssignSubjectDialog}
          onOpenChange={(open) => {
            setShowAssignSubjectDialog(open);
            if (!open) setTeacherToAssignSubject(null);
          }}
          teacher={teacherToAssignSubject}
          onSuccess={mutateTeachers}
        />
      )}
    </div>
  );
}
