'use client';

import { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar, GraduationCap, Users, BookOpen, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { AcademicYearsTab } from '@/components/settings/academic/AcademicYearsTab';
import { ClassesTab } from '@/components/settings/academic/ClassesTab';
import { SectionsTab } from '@/components/settings/academic/SectionsTab';
import { SectionSubjectsTab } from '@/components/settings/academic/SectionSubjectsTab';

function AcademicSettingsContent() {
  const [activeTab, setActiveTab] = useState('years');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/settings">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Academic Settings</h2>
          <p className="text-muted-foreground">
            Manage academic years, classes, sections, and curriculum configuration
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="years" className="gap-2">
            <Calendar className="h-4 w-4 hidden sm:block" />
            Academic Years
          </TabsTrigger>
          <TabsTrigger value="classes" className="gap-2">
            <GraduationCap className="h-4 w-4 hidden sm:block" />
            Classes
          </TabsTrigger>
          <TabsTrigger value="sections" className="gap-2">
            <Users className="h-4 w-4 hidden sm:block" />
            Sections
          </TabsTrigger>
          <TabsTrigger value="subjects" className="gap-2">
            <BookOpen className="h-4 w-4 hidden sm:block" />
            Section Subjects
          </TabsTrigger>
        </TabsList>

        <TabsContent value="years">
          <AcademicYearsTab />
        </TabsContent>

        <TabsContent value="classes">
          <ClassesTab />
        </TabsContent>

        <TabsContent value="sections">
          <SectionsTab />
        </TabsContent>

        <TabsContent value="subjects">
          <SectionSubjectsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function AcademicSettingsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="SETTINGS">
          <AcademicSettingsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
