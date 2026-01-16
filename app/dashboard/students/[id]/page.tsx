'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import { StudentViewHeader, StudentViewTabs } from '@/components/students/view';
import { DeleteConfirmDialog } from '@/components/students/DeleteConfirmDialog';
import { StudentEditDialog } from '@/components/students/StudentEditDialog';
import { useModulePermissions } from '@/hooks/usePermissions';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface StudentData {
  id: string;
  admission_number: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  photo_url?: string;
  date_of_birth?: string;
  gender?: string;
  blood_group?: string;
  category?: string;
  nationality?: string;
  religion?: string;
  aadhar_number?: string;
  phone?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
  medical_conditions?: string;
  allergies?: string;
  previous_school?: string;
  tc_number?: string;
  tc_date?: string;
  notes?: string;
  current_enrollment?: {
    id: string;
    academic_year_name: string;
    class_name: string;
    section_name: string;
    roll_number: number | null;
    status: string;
  } | null;
  enrollments?: any[];
  parents?: any[];
  _allowedFields: string[];
}

interface PermissionsData {
  canUpdate: boolean;
  viewFields: string[];
  updateFields: string[];
  fieldPermissions: {
    viewOnly: string[];
    editable: string[];
    hidden: string[];
  };
  isSuperAdmin?: boolean;
  enrollment?: {
    canEditCurrent: boolean;
    canEditHistorical: boolean;
    superAdminOnlyFields: string[];
  };
  parents?: {
    lightweightEditableFields: string[];
    canEditFullProfile: boolean;
  };
}

function StudentViewContent() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.id as string;

  const [student, setStudent] = useState<StudentData | null>(null);
  const [permissions, setPermissions] = useState<PermissionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const { permissions: modulePermissions } = useModulePermissions('STUDENTS');

  const canDelete = modulePermissions && modulePermissions['delete'] !== undefined;

  const fetchStudent = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/students/${studentId}`);
      const result = await response.json();

      if (!response.ok) {
        if (response.status === 404) {
          setError('Student not found');
        } else if (response.status === 403) {
          setError('You do not have permission to view this student');
        } else {
          setError(result.error || 'Failed to fetch student');
        }
        return;
      }

      setStudent(result.data);
      setPermissions(result.permissions);
    } catch (err) {
      setError('An error occurred while fetching student data');
      console.error('Error fetching student:', err);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    if (studentId) {
      fetchStudent();
    }
  }, [studentId, fetchStudent]);

  const handleEditSuccess = useCallback(() => {
    fetchStudent();
  }, [fetchStudent]);

  const handleDelete = async () => {
    if (!student) return;

    setIsDeleting(true);
    try {
      const response = await fetch('/api/students/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [student.id] }),
      });

      if (response.ok) {
        router.push('/dashboard/students');
      } else {
        const result = await response.json();
        console.error('Error deleting student:', result.error);
      }
    } catch (error) {
      console.error('Error deleting student:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-white border-b px-6 py-4">
          <Skeleton className="h-6 w-32 mb-4" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
        </div>
        <div className="px-6">
          <Skeleton className="h-10 w-full mb-6" />
          <div className="grid grid-cols-2 gap-6">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px] p-6">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!student || !permissions) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StudentViewHeader
        student={student}
        canUpdate={permissions.canUpdate}
        canDelete={canDelete || false}
        onEdit={() => setShowEditDialog(true)}
        onDelete={() => setShowDeleteDialog(true)}
      />

      <div className="px-6 py-6">
        <StudentViewTabs
          student={student}
          allowedFields={permissions.viewFields}
          parents={student.parents}
        />
      </div>

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        students={student ? [student as any] : []}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
      />

      <StudentEditDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        student={student}
        permissions={permissions}
        onSuccess={handleEditSuccess}
      />
    </div>
  );
}

export default function StudentViewPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="STUDENTS">
          <StudentViewContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
