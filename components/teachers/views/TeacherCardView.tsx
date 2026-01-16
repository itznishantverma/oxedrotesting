'use client';

import { Mail, Phone, Building2, Briefcase } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  TeacherWithDetails,
  getTeacherFullName,
  getTeacherInitials,
  getEmploymentStatusBadgeColor,
} from '@/lib/types/teachers';

interface TeacherCardViewProps {
  teachers: TeacherWithDetails[];
  permissions: Record<string, unknown> | null;
  onView?: (teacher: TeacherWithDetails) => void;
  onEdit?: (teacher: TeacherWithDetails) => void;
  onDelete?: (teacher: TeacherWithDetails) => void;
  onAssignClass?: (teacher: TeacherWithDetails) => void;
  onAssignSubject?: (teacher: TeacherWithDetails) => void;
}

export function TeacherCardView({
  teachers,
  permissions,
  onView,
  onEdit,
  onDelete,
  onAssignClass,
  onAssignSubject,
}: TeacherCardViewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {teachers.map((teacher) => (
        <Card key={teacher.id} className="overflow-hidden">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center mb-4">
              <Avatar className="h-20 w-20 mb-3">
                <AvatarImage
                  src={teacher.photo_url || undefined}
                  alt={getTeacherFullName(teacher)}
                />
                <AvatarFallback className="text-lg">
                  {getTeacherInitials(teacher)}
                </AvatarFallback>
              </Avatar>
              <h3 className="font-semibold text-lg">
                {getTeacherFullName(teacher)}
              </h3>
              <p className="text-sm text-muted-foreground font-mono">
                {teacher.employee_id}
              </p>
              <Badge
                variant="outline"
                className={`mt-2 ${getEmploymentStatusBadgeColor(teacher.employment_status)}`}
              >
                {teacher.employment_status.replace('_', ' ')}
              </Badge>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <span>{teacher.designation}</span>
              </div>
              {teacher.department && (
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <span>{teacher.department}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{teacher.phone_primary}</span>
              </div>
              {teacher.personal_email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="truncate">{teacher.personal_email}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {teacher.employment_types?.name || 'Unknown Type'}
              </span>
              {teacher.user_id ? (
                <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200 text-xs">
                  Account Active
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-gray-100 text-gray-600 border-gray-200 text-xs">
                  No Account
                </Badge>
              )}
            </div>
          </CardContent>

          <CardFooter className="bg-muted/50 gap-2">
            {onView && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onView(teacher)}
              >
                View
              </Button>
            )}
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onEdit(teacher)}
              >
                Edit
              </Button>
            )}
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
