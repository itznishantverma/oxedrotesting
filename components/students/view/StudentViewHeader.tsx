'use client';

import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getStatusBadgeColor } from '@/lib/types/students';

interface StudentViewHeaderProps {
  student: {
    id: string;
    admission_number: string;
    first_name?: string;
    middle_name?: string;
    last_name?: string;
    photo_url?: string;
    current_enrollment?: {
      class_name: string;
      section_name: string;
      roll_number: number | null;
      status: string;
    } | null;
  };
  canUpdate: boolean;
  canDelete: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function StudentViewHeader({
  student,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: StudentViewHeaderProps) {
  const router = useRouter();

  const fullName = [student.first_name, student.middle_name, student.last_name]
    .filter(Boolean)
    .join(' ') || 'Unnamed Student';

  const initials = [student.first_name, student.last_name]
    .filter(Boolean)
    .map((n) => n?.[0]?.toUpperCase())
    .join('') || 'S';

  return (
    <div className="bg-white border-b">
      <div className="px-6 py-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={() => router.push('/dashboard/students')}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Students
          </Button>
        </div>

        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20 border-2 border-slate-200">
              <AvatarImage src={student.photo_url || undefined} alt={fullName} />
              <AvatarFallback className="bg-slate-100 text-slate-600 text-xl">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight">{fullName}</h1>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="font-medium">{student.admission_number}</span>
                {student.current_enrollment && (
                  <>
                    <span className="text-slate-300">|</span>
                    <span>
                      {student.current_enrollment.class_name} -{' '}
                      {student.current_enrollment.section_name}
                    </span>
                    {student.current_enrollment.roll_number && (
                      <>
                        <span className="text-slate-300">|</span>
                        <span>Roll No: {student.current_enrollment.roll_number}</span>
                      </>
                    )}
                  </>
                )}
              </div>
              {student.current_enrollment && (
                <Badge
                  variant="outline"
                  className={getStatusBadgeColor(student.current_enrollment.status as any)}
                >
                  {student.current_enrollment.status}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canUpdate && onEdit && (
              <Button onClick={onEdit}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Student
              </Button>
            )}
            {canDelete && onDelete && (
              <Button variant="destructive" onClick={onDelete}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
