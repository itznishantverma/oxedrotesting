'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import { StudentEditForm } from '@/components/students/edit';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Shield } from 'lucide-react';

interface StudentData {
  id: string;
  admission_number: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  photo_url?: string;
  [key: string]: any;
}

interface PermissionsData {
  canUpdate: boolean;
  viewFields: string[];
  updateFields: string[];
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

function StudentEditContent() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.id as string;

  const [student, setStudent] = useState<StudentData | null>(null);
  const [permissions, setPermissions] = useState<PermissionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchStudent = async () => {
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
    };

    if (studentId) {
      fetchStudent();
    }
  }, [studentId]);

  const handleSave = async (data: any): Promise<boolean> => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/students/${studentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        router.push(`/dashboard/students/${studentId}`);
        return true;
      } else {
        const result = await response.json();
        console.error('Error updating student:', result.error);
        return false;
      }
    } catch (error) {
      console.error('Error updating student:', error);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-white border-b px-6 py-4">
          <Skeleton className="h-6 w-32 mb-4" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </div>
        <div className="px-6 space-y-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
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

  if (!permissions.canUpdate) {
    return (
      <div className="flex items-center justify-center min-h-[400px] p-6">
        <Alert className="max-w-md">
          <Shield className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You do not have permission to edit this student. Please contact your
            administrator if you believe this is an error.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const fullName = [student.first_name, student.middle_name, student.last_name]
    .filter(Boolean)
    .join(' ') || 'Unnamed Student';

  const initials = [student.first_name, student.last_name]
    .filter(Boolean)
    .map((n) => n?.[0]?.toUpperCase())
    .join('') || 'S';

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b">
        <div className="px-6 py-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2"
              onClick={() => router.push(`/dashboard/students/${studentId}`)}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Student
            </Button>
          </div>

          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-slate-200">
              <AvatarImage src={student.photo_url || undefined} alt={fullName} />
              <AvatarFallback className="bg-slate-100 text-slate-600 text-lg">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div>
              <h1 className="text-xl font-bold tracking-tight">Edit Student</h1>
              <p className="text-sm text-muted-foreground">
                {fullName} ({student.admission_number})
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-6">
        <StudentEditForm
          student={student}
          viewFields={permissions.viewFields}
          updateFields={permissions.updateFields}
          onSave={handleSave}
          isSaving={isSaving}
          permissions={permissions}
        />
      </div>
    </div>
  );
}

export default function StudentEditPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="STUDENTS">
          <StudentEditContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
