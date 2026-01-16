'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { Clock } from 'lucide-react';

function TimetableContent() {
  return (
    <ModulePlaceholder
      icon={Clock}
      title="Timetable"
      description="Schedule and manage class timetables"
      moduleCode="TIMETABLE"
    />
  );
}

export default function TimetablePage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="TIMETABLE">
          <TimetableContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
