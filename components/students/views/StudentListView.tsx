'use client';

import { Users } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { StudentWithCurrentEnrollment, getStatusBadgeColor } from '@/lib/types/students';
import { StudentActions } from '../StudentActions';

interface StudentListViewProps {
  students: StudentWithCurrentEnrollment[];
  selectedIds: Set<string>;
  onSelectStudent: (id: string, selected: boolean) => void;
  permissions: Record<string, unknown> | null;
  onView?: (student: StudentWithCurrentEnrollment) => void;
  onEdit?: (student: StudentWithCurrentEnrollment) => void;
  onDelete?: (student: StudentWithCurrentEnrollment) => void;
}

export function StudentListView({
  students,
  selectedIds,
  onSelectStudent,
  permissions,
  onView,
  onEdit,
  onDelete,
}: StudentListViewProps) {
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
    <div className="space-y-3">
      {students.map((student) => {
        const isSelected = selectedIds.has(student.id);
        return (
          <Card
            key={student.id}
            className={`hover:shadow-md transition-all ${
              isSelected ? 'ring-2 ring-primary bg-muted/30' : ''
            }`}
          >
            <CardContent className="py-4">
              <div className="flex items-center gap-4">
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) =>
                    onSelectStudent(student.id, checked === true)
                  }
                  aria-label={`Select ${getFullName(student)}`}
                />
                <Avatar className="h-14 w-14">
                  <AvatarImage
                    src={student.photo_url || undefined}
                    alt={getFullName(student)}
                  />
                  <AvatarFallback>{getInitials(student)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{getFullName(student)}</h3>
                    <span className="text-sm text-muted-foreground font-mono">
                      ({student.admission_number})
                    </span>
                  </div>
                  {student.current_enrollment ? (
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span>
                        {student.current_enrollment.class_name} - {student.current_enrollment.section_name}
                      </span>
                      {student.current_enrollment.roll_number && (
                        <span>Roll: {student.current_enrollment.roll_number}</span>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">No active enrollment</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {student.current_enrollment ? (
                    <Badge
                      variant="outline"
                      className={getStatusBadgeColor(student.current_enrollment.status)}
                    >
                      {student.current_enrollment.status}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-gray-100 text-gray-800">
                      Not Enrolled
                    </Badge>
                  )}
                  <StudentActions
                    student={student}
                    permissions={permissions}
                    onView={onView}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    variant="icons"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
