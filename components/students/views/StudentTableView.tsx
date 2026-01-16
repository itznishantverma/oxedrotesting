'use client';

import { Users } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StudentWithCurrentEnrollment, getStatusBadgeColor } from '@/lib/types/students';
import { StudentActions } from '../StudentActions';
import { useSelectionState } from '@/hooks/useStudentSelection';

interface StudentTableViewProps {
  students: StudentWithCurrentEnrollment[];
  selectedIds: Set<string>;
  onSelectStudent: (id: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  permissions: Record<string, unknown> | null;
  onView?: (student: StudentWithCurrentEnrollment) => void;
  onEdit?: (student: StudentWithCurrentEnrollment) => void;
  onDelete?: (student: StudentWithCurrentEnrollment) => void;
}

export function StudentTableView({
  students,
  selectedIds,
  onSelectStudent,
  onSelectAll,
  permissions,
  onView,
  onEdit,
  onDelete,
}: StudentTableViewProps) {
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

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">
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
            </TableHead>
            <TableHead className="w-12"></TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Admission No.</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Section</TableHead>
            <TableHead>Roll No.</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((student) => (
            <TableRow
              key={student.id}
              className={selectedIds.has(student.id) ? 'bg-muted/50' : ''}
            >
              <TableCell>
                <Checkbox
                  checked={selectedIds.has(student.id)}
                  onCheckedChange={(checked) =>
                    onSelectStudent(student.id, checked === true)
                  }
                  aria-label={`Select ${getFullName(student)}`}
                />
              </TableCell>
              <TableCell>
                <Avatar className="h-8 w-8">
                  <AvatarImage
                    src={student.photo_url || undefined}
                    alt={getFullName(student)}
                  />
                  <AvatarFallback className="text-xs">
                    {getInitials(student)}
                  </AvatarFallback>
                </Avatar>
              </TableCell>
              <TableCell className="font-medium">{getFullName(student)}</TableCell>
              <TableCell className="font-mono text-sm">
                {student.admission_number}
              </TableCell>
              <TableCell>
                {student.current_enrollment?.class_name || (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                {student.current_enrollment?.section_name || (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                {student.current_enrollment?.roll_number || (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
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
              </TableCell>
              <TableCell className="text-right">
                <StudentActions
                  student={student}
                  permissions={permissions}
                  onView={onView}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  variant="icons"
                />
              </TableCell>
            </TableRow>
          ))}
          {students.length === 0 && (
            <TableRow>
              <TableCell colSpan={9} className="h-24 text-center">
                <div className="flex flex-col items-center justify-center">
                  <Users className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">No students found</p>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
