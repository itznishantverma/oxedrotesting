'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Search, Filter, Plus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StudentWithCurrentEnrollment } from '@/lib/types/students';
import { ViewMode, VIEW_MODE_STORAGE_KEY, DEFAULT_VIEW_MODE } from '@/lib/types/student-views';
import { useModulePermissions } from '@/hooks/usePermissions';
import { useStudentSelection } from '@/hooks/useStudentSelection';
import { useStudentsWithSmartCache } from '@/hooks/api/use-students';
import { useDataCache } from '@/contexts/DataCacheContext';
import { RefreshButton, DataUpdateNotification } from '@/components/common';
import { AddStudentDialog } from './AddStudentDialog';
import { BulkUploadDialog } from './BulkUploadDialog';
import { ViewLayoutToggle } from './ViewLayoutToggle';
import { BulkActionsBar } from './BulkActionsBar';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import {
  StudentTableView,
  StudentGridView,
  StudentListView,
  StudentCompactView,
} from './views';

export function StudentList() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showBulkUploadDialog, setShowBulkUploadDialog] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(DEFAULT_VIEW_MODE);
  const [studentsToDelete, setStudentsToDelete] = useState<StudentWithCurrentEnrollment[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { permissions } = useModulePermissions('STUDENTS');
  const { updateCacheTimestamp } = useDataCache();

  const {
    displayedStudents,
    pagination,
    isLoading,
    isValidating,
    mutate,
    hasNewChanges,
    refreshFromCache,
    dismissChanges,
  } = useStudentsWithSmartCache({
    page,
    limit: 20,
    search: searchTerm || undefined,
  });

  const totalPages = pagination.totalPages;

  useEffect(() => {
    if (!isLoading && displayedStudents.length > 0) {
      updateCacheTimestamp('students');
    }
  }, [isLoading, displayedStudents.length, updateCacheTimestamp]);

  const {
    selectedIds,
    selectStudent,
    selectAll,
    clearSelection,
    getSelectedStudents,
    selectedCount,
  } = useStudentSelection();

  useEffect(() => {
    const stored = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (stored && ['table', 'grid', 'list', 'compact'].includes(stored)) {
      setViewMode(stored as ViewMode);
    }
  }, []);

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  };

  const hasPermission = (action: string) => {
    return permissions && permissions[action] !== undefined;
  };

  useEffect(() => {
    clearSelection();
  }, [page, searchTerm, clearSelection]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handleSelectStudent = (id: string, selected: boolean) => {
    selectStudent(id, selected);
  };

  const handleSelectAll = (selected: boolean) => {
    selectAll(displayedStudents, selected);
  };

  const handleView = (student: StudentWithCurrentEnrollment) => {
    router.push(`/dashboard/students/${student.id}`);
  };

  const handleEdit = (student: StudentWithCurrentEnrollment) => {
    router.push(`/dashboard/students/${student.id}/edit`);
  };

  const handleSingleDelete = (student: StudentWithCurrentEnrollment) => {
    setStudentsToDelete([student]);
    setShowDeleteDialog(true);
  };

  const handleBulkDelete = () => {
    const selected = getSelectedStudents(displayedStudents);
    if (selected.length > 0) {
      setStudentsToDelete(selected);
      setShowDeleteDialog(true);
    }
  };

  const handleConfirmDelete = async () => {
    if (studentsToDelete.length === 0) return;

    setIsDeleting(true);
    try {
      const ids = studentsToDelete.map((s) => s.id);
      const response = await fetch('/api/students/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });

      if (response.ok) {
        await mutate();
        clearSelection();
      } else {
        const result = await response.json();
        console.error('Error deleting students:', result.error);
      }
    } catch (error) {
      console.error('Error deleting students:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
      setStudentsToDelete([]);
    }
  };

  const handleRefreshComplete = () => {
    updateCacheTimestamp('students');
  };

  const handleDataRefresh = useCallback(() => {
    refreshFromCache();
    clearSelection();
  }, [refreshFromCache, clearSelection]);

  const handleDataDismiss = useCallback(() => {
    dismissChanges();
  }, [dismissChanges]);

  const renderView = () => {
    const commonProps = {
      students: displayedStudents,
      selectedIds,
      onSelectStudent: handleSelectStudent,
      permissions,
      onView: hasPermission('view') ? handleView : undefined,
      onEdit: hasPermission('update') ? handleEdit : undefined,
      onDelete: hasPermission('delete') ? handleSingleDelete : undefined,
    };

    switch (viewMode) {
      case 'table':
        return (
          <StudentTableView
            {...commonProps}
            onSelectAll={handleSelectAll}
          />
        );
      case 'grid':
        return <StudentGridView {...commonProps} />;
      case 'list':
        return <StudentListView {...commonProps} />;
      case 'compact':
        return (
          <StudentCompactView
            {...commonProps}
            onSelectAll={handleSelectAll}
          />
        );
      default:
        return (
          <StudentTableView
            {...commonProps}
            onSelectAll={handleSelectAll}
          />
        );
    }
  };

  if (isLoading && displayedStudents.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading students...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Students</h2>
          <p className="text-muted-foreground">
            Manage student records and enrollments
          </p>
        </div>
        <div className="flex items-center gap-3">
          <RefreshButton
            module="students"
            onRefresh={handleRefreshComplete}
            variant="outline"
          />
          {hasPermission('create') && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Student
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setShowAddDialog(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Single Student
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowBulkUploadDialog(true)}>
                  <Upload className="mr-2 h-4 w-4" />
                  Bulk Upload
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or admission number..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" size="icon">
          <Filter className="h-4 w-4" />
        </Button>
        <ViewLayoutToggle value={viewMode} onChange={handleViewModeChange} />
        {isValidating && !isLoading && (
          <span className="text-xs text-muted-foreground">Syncing...</span>
        )}
      </div>

      {displayedStudents.length === 0 && !isLoading ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No students found</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              {searchTerm
                ? 'Try adjusting your search criteria'
                : 'Get started by adding your first student'}
            </p>
            {hasPermission('create') && !searchTerm && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add First Student
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center">
                  <DropdownMenuItem onClick={() => setShowAddDialog(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Single Student
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowBulkUploadDialog(true)}>
                    <Upload className="mr-2 h-4 w-4" />
                    Bulk Upload
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {renderView()}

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

      <BulkActionsBar
        selectedCount={selectedCount}
        permissions={permissions}
        onClearSelection={clearSelection}
        onBulkDelete={hasPermission('delete') ? handleBulkDelete : undefined}
      />

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        students={studentsToDelete}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

      <AddStudentDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={() => mutate()}
      />

      <BulkUploadDialog
        open={showBulkUploadDialog}
        onOpenChange={setShowBulkUploadDialog}
        onSuccess={() => mutate()}
      />

      <DataUpdateNotification
        show={hasNewChanges}
        onRefresh={handleDataRefresh}
        onDismiss={handleDataDismiss}
      />
    </div>
  );
}
