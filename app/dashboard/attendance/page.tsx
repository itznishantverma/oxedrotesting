'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { Calendar } from 'lucide-react';

function AttendanceContent() {
  return (
    <ModulePlaceholder
      icon={Calendar}
      title="Attendance"
      description="Track and manage student attendance"
      moduleCode="ATTENDANCE"
    />
  );
}

export default function AttendancePage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="ATTENDANCE">
          <AttendanceContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
