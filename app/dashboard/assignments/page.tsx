'use client';

import { Users, BookOpen, Calendar, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import Link from 'next/link';

function AssignmentsContent() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Assignments</h2>
        <p className="text-muted-foreground">
          Manage teacher-class and teacher-subject assignments across the school
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="border-dashed">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Users className="h-8 w-8 text-blue-600" />
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                Coming Soon
              </Badge>
            </div>
            <CardTitle className="mt-4">Class Teachers</CardTitle>
            <CardDescription>
              View and manage all class teacher assignments across sections
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Bulk assign class teachers
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                View primary/co-teacher distribution
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Export assignment reports
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardHeader>
            <div className="flex items-center justify-between">
              <BookOpen className="h-8 w-8 text-green-600" />
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                Coming Soon
              </Badge>
            </div>
            <CardTitle className="mt-4">Subject Teachers</CardTitle>
            <CardDescription>
              Manage subject-wise teacher assignments for all sections
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Assign subjects to teachers
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Track periods per week
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Manage workload distribution
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Calendar className="h-8 w-8 text-cyan-600" />
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                Coming Soon
              </Badge>
            </div>
            <CardTitle className="mt-4">Academic Year Overview</CardTitle>
            <CardDescription>
              View assignments for current and past academic years
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Compare year-over-year changes
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Copy assignments to new year
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                Archive historical data
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-blue-900">
                Need to manage individual teacher assignments?
              </h3>
              <p className="text-blue-700 mt-1">
                Visit the Teachers module to view and edit assignments for specific teachers.
              </p>
            </div>
            <Button asChild>
              <Link href="/dashboard/teachers">
                Go to Teachers
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="border rounded-lg p-8 text-center bg-muted/20">
        <h3 className="text-lg font-semibold mb-2">This Module is Under Development</h3>
        <p className="text-muted-foreground max-w-lg mx-auto">
          The Assignments module will provide a comprehensive view of all teacher assignments
          across the school. For now, you can manage individual teacher assignments through
          the Teachers module.
        </p>
      </div>
    </div>
  );
}

export default function AssignmentsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="TEACHERS">
          <AssignmentsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
