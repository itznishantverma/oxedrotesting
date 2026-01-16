'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { Bell } from 'lucide-react';

function NotificationsContent() {
  return (
    <ModulePlaceholder
      icon={Bell}
      title="Notifications"
      description="Send and manage notifications"
      moduleCode="NOTIFICATIONS"
    />
  );
}

export default function NotificationsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="NOTIFICATIONS">
          <NotificationsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
