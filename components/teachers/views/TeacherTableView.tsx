'use client';

import { Users } from 'lucide-react';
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
import {
  TeacherWithDetails,
  getTeacherFullName,
  getTeacherInitials,
  getEmploymentStatusBadgeColor,
} from '@/lib/types/teachers';
import { TeacherActions } from '../TeacherActions';

interface TeacherTableViewProps {
  teachers: TeacherWithDetails[];
  permissions: Record<string, unknown> | null;
  onView?: (teacher: TeacherWithDetails) => void;
  onEdit?: (teacher: TeacherWithDetails) => void;
  onDelete?: (teacher: TeacherWithDetails) => void;
  onAssignClass?: (teacher: TeacherWithDetails) => void;
  onAssignSubject?: (teacher: TeacherWithDetails) => void;
}

export function TeacherTableView({
  teachers,
  permissions,
  onView,
  onEdit,
  onDelete,
  onAssignClass,
  onAssignSubject,
}: TeacherTableViewProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12"></TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Employee ID</TableHead>
            <TableHead>Designation</TableHead>
            <TableHead>Department</TableHead>
            <TableHead className="text-center">Classes</TableHead>
            <TableHead className="text-center">Subjects</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Account</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {teachers.map((teacher) => (
            <TableRow key={teacher.id}>
              <TableCell>
                <Avatar className="h-8 w-8">
                  <AvatarImage
                    src={teacher.photo_url || undefined}
                    alt={getTeacherFullName(teacher)}
                  />
                  <AvatarFallback className="text-xs">
                    {getTeacherInitials(teacher)}
                  </AvatarFallback>
                </Avatar>
              </TableCell>
              <TableCell className="font-medium">
                {getTeacherFullName(teacher)}
              </TableCell>
              <TableCell className="font-mono text-sm">
                {teacher.employee_id}
              </TableCell>
              <TableCell>{teacher.designation}</TableCell>
              <TableCell>
                {teacher.department || (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell className="text-center">
                {(teacher.class_teacher_count ?? 0) > 0 ? (
                  <Badge variant="secondary" className="min-w-[28px]">
                    {teacher.class_teacher_count}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell className="text-center">
                {(teacher.subject_teacher_count ?? 0) > 0 ? (
                  <Badge variant="secondary" className="min-w-[28px]">
                    {teacher.subject_teacher_count}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={getEmploymentStatusBadgeColor(teacher.employment_status)}
                >
                  {teacher.employment_status.replace('_', ' ')}
                </Badge>
              </TableCell>
              <TableCell>
                {teacher.user_id ? (
                  <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-gray-100 text-gray-600 border-gray-200">
                    No Account
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                <TeacherActions
                  teacher={teacher}
                  permissions={permissions}
                  onView={onView}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onAssignClass={onAssignClass}
                  onAssignSubject={onAssignSubject}
                  variant="icons"
                />
              </TableCell>
            </TableRow>
          ))}
          {teachers.length === 0 && (
            <TableRow>
              <TableCell colSpan={10} className="h-24 text-center">
                <div className="flex flex-col items-center justify-center">
                  <Users className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">No teachers found</p>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
