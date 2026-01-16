'use client';

import { Users } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { StudentWithCurrentEnrollment } from '@/lib/types/students';
import { StudentActions } from '../StudentActions';
import { useSelectionState } from '@/hooks/useStudentSelection';

interface StudentCompactViewProps {
  students: StudentWithCurrentEnrollment[];
  selectedIds: Set<string>;
  onSelectStudent: (id: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  permissions: Record<string, unknown> | null;
  onView?: (student: StudentWithCurrentEnrollment) => void;
  onEdit?: (student: StudentWithCurrentEnrollment) => void;
  onDelete?: (student: StudentWithCurrentEnrollment) => void;
}

const statusColors: Record<string, string> = {
  active: 'bg-green-500',
  passed: 'bg-blue-500',
  failed: 'bg-red-500',
  repeat: 'bg-yellow-500',
  transferred_out: 'bg-gray-500',
  withdrawn: 'bg-gray-400',
  suspended: 'bg-orange-500',
  graduated: 'bg-teal-500',
};

export function StudentCompactView({
  students,
  selectedIds,
  onSelectStudent,
  onSelectAll,
  permissions,
  onView,
  onEdit,
  onDelete,
}: StudentCompactViewProps) {
  const { isAllSelected, isIndeterminate } = useSelectionState(selectedIds, students.length);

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
    <div className="border rounded-md">
      <div className="flex items-center gap-3 px-4 py-2 border-b bg-muted/50">
        <Checkbox
          checked={isAllSelected}
          ref={(el) => {
            if (el) {
              (el as any).indeterminate = isIndeterminate;
            }
          }}
          onCheckedChange={(checked) => onSelectAll(checked === true)}
          aria-label="Select all"
        />
        <span className="text-sm font-medium text-muted-foreground">Select All</span>
      </div>
      <div className="divide-y">
        {students.map((student) => {
          const isSelected = selectedIds.has(student.id);
          const statusColor = student.current_enrollment
            ? statusColors[student.current_enrollment.status] || 'bg-gray-400'
            : 'bg-gray-300';

          return (
            <div
              key={student.id}
              className={`flex items-center gap-3 px-4 py-2 hover:bg-muted/50 transition-colors group ${
                isSelected ? 'bg-muted/30' : ''
              }`}
            >
              <Checkbox
                checked={isSelected}
                onCheckedChange={(checked) =>
                  onSelectStudent(student.id, checked === true)
                }
                aria-label={`Select ${getFullName(student)}`}
              />
              <Avatar className="h-7 w-7">
                <AvatarImage
                  src={student.photo_url || undefined}
                  alt={getFullName(student)}
                />
                <AvatarFallback className="text-xs">
                  {getInitials(student)}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium flex-1 truncate min-w-0">
                {getFullName(student)}
              </span>
              <span className="text-sm text-muted-foreground font-mono w-28 truncate">
                {student.admission_number}
              </span>
              <span className="text-sm text-muted-foreground w-32 truncate">
                {student.current_enrollment
                  ? `${student.current_enrollment.class_name} - ${student.current_enrollment.section_name}`
                  : 'Not Enrolled'}
              </span>
              <div
                className={`w-2 h-2 rounded-full ${statusColor}`}
                title={student.current_enrollment?.status || 'Not enrolled'}
              />
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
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
          );
        })}
      </div>
    </div>
  );
}
