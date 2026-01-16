'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings, GraduationCap, Users, Bell, Shield, Building2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface SettingsCard {
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
  available: boolean;
}

const settingsCards: SettingsCard[] = [
  {
    title: 'Academic Settings',
    description: 'Manage academic years, classes, sections, and curriculum configuration',
    icon: GraduationCap,
    href: '/dashboard/settings/academic',
    available: true,
  },
  {
    title: 'User Management',
    description: 'Manage user accounts, roles, and permissions',
    icon: Users,
    href: '/dashboard/settings/users',
    available: false,
  },
  {
    title: 'Notifications',
    description: 'Configure email, SMS, and push notification settings',
    icon: Bell,
    href: '/dashboard/settings/notifications',
    available: false,
  },
  {
    title: 'Security',
    description: 'Configure authentication, password policies, and access controls',
    icon: Shield,
    href: '/dashboard/settings/security',
    available: false,
  },
  {
    title: 'Institution',
    description: 'Update school information, logo, and branding',
    icon: Building2,
    href: '/dashboard/settings/institution',
    available: false,
  },
];

function SettingsContent() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">
          Configure and manage your school management system
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {settingsCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.title}
              className={card.available ? 'hover:shadow-md transition-shadow' : 'opacity-60'}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <Icon className="h-6 w-6 text-blue-600" />
                  </div>
                  {!card.available && (
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                      Coming Soon
                    </span>
                  )}
                </div>
                <CardTitle className="mt-4">{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {card.available ? (
                  <Button asChild className="w-full">
                    <Link href={card.href}>
                      Open Settings
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button disabled className="w-full">
                    Coming Soon
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="SETTINGS">
          <SettingsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
