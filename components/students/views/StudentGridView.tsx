'use client';

import { Users } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { StudentWithCurrentEnrollment, getStatusBadgeColor } from '@/lib/types/students';
import { StudentActions } from '../StudentActions';

interface StudentGridViewProps {
  students: StudentWithCurrentEnrollment[];
  selectedIds: Set<string>;
  onSelectStudent: (id: string, selected: boolean) => void;
  permissions: Record<string, unknown> | null;
  onView?: (student: StudentWithCurrentEnrollment) => void;
  onEdit?: (student: StudentWithCurrentEnrollment) => void;
  onDelete?: (student: StudentWithCurrentEnrollment) => void;
}

export function StudentGridView({
  students,
  selectedIds,
  onSelectStudent,
  permissions,
  onView,
  onEdit,
  onDelete,
}: StudentGridViewProps) {
  const getInitials = (student: StudentWithCurrentEnrollment) => {
    const first = student.first_name?.[0] || '';
    const last = student.last_name?.[0] || '';
    return (first + last).toUpperCase() || 'ST';
  };

  const getFullName = (student: StudentWithCurrentEnrollment) => {
    return [student.first_name, student.middle_name, student.last_name]
      .filter(Boolean)
      .join(' ');
  };

  if (students.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Users className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No students found</h3>
          <p className="text-sm text-muted-foreground">
            Try adjusting your search criteria
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {students.map((student) => {
        const isSelected = selectedIds.has(student.id);
        return (
          <Card
            key={student.id}
            className={`hover:shadow-lg transition-all cursor-pointer relative ${
              isSelected ? 'ring-2 ring-primary bg-muted/30' : ''
            }`}
          >
            <div className="absolute top-3 left-3 z-10">
              <Checkbox
                checked={isSelected}
                onCheckedChange={(checked) =>
                  onSelectStudent(student.id, checked === true)
                }
                aria-label={`Select ${getFullName(student)}`}
                className="bg-background"
              />
            </div>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3 pl-6">
                <Avatar className="h-12 w-12">
                  <AvatarImage
                    src={student.photo_url || undefined}
                    alt={getFullName(student)}
                  />
                  <AvatarFallback>{getInitials(student)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{getFullName(student)}</h3>
                  <p className="text-sm text-muted-foreground font-mono">
                    {student.admission_number}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {student.current_enrollment ? (
                <>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Class:</span>
                      <span className="ml-1 font-medium">
                        {student.current_enrollment.class_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Section:</span>
                      <span className="ml-1 font-medium">
                        {student.current_enrollment.section_name}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    {student.current_enrollment.roll_number && (
                      <div>
                        <span className="text-muted-foreground">Roll:</span>
                        <span className="ml-1 font-medium">
                          {student.current_enrollment.roll_number}
                        </span>
                      </div>
                    )}
                    <Badge
                      variant="outline"
                      className={getStatusBadgeColor(student.current_enrollment.status)}
                    >
                      {student.current_enrollment.status}
                    </Badge>
                  </div>
                </>
              ) : (
                <div className="text-center py-2">
                  <Badge variant="outline" className="bg-gray-100 text-gray-800">
                    Not Enrolled
                  </Badge>
                </div>
              )}
              <div className="pt-2 border-t">
                <StudentActions
                  student={student}
                  permissions={permissions}
                  onView={onView}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  variant="buttons"
                />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
