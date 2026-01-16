'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { TeacherWithDetails, getTeacherFullName } from '@/lib/types/teachers';

interface AcademicYear {
  id: string;
  year_name: string;
  is_current: boolean;
}

interface AcademicClass {
  id: string;
  class_name: string;
}

interface AcademicSection {
  id: string;
  section_name: string;
  academic_classes: AcademicClass;
}

interface AssignClassTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: TeacherWithDetails;
  onSuccess: () => void;
}

export function AssignClassTeacherDialog({
  open,
  onOpenChange,
  teacher,
  onSuccess,
}: AssignClassTeacherDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [sections, setSections] = useState<AcademicSection[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [selectedYearId, setSelectedYearId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);

  useEffect(() => {
    if (open) {
      fetchData();
    }
  }, [open]);

  const fetchData = async () => {
    setLoadingData(true);
    try {
      const [yearsRes, sectionsRes] = await Promise.all([
        fetch('/api/academic/years'),
        fetch('/api/academic/sections'),
      ]);

      if (yearsRes.ok) {
        const yearsData = await yearsRes.json();
        setAcademicYears(yearsData.data || []);
        const currentYear = yearsData.data?.find((y: AcademicYear) => y.is_current);
        if (currentYear) {
          setSelectedYearId(currentYear.id);
        }
      }

      if (sectionsRes.ok) {
        const sectionsData = await sectionsRes.json();
        setSections(sectionsData.data || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!selectedYearId || !selectedSectionId) {
        throw new Error('Please select an academic year and section');
      }

      const response = await fetch('/api/class-teachers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          teacher_id: teacher.id,
          section_id: selectedSectionId,
          academic_year_id: selectedYearId,
          is_primary: isPrimary,
        }),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to assign class teacher');
      }

      toast({
        title: 'Success',
        description: 'Class teacher assigned successfully',
      });
      onSuccess();
      handleClose();
    } catch (error: any) {
      console.error('Error assigning class teacher:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to assign class teacher',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedYearId('');
    setSelectedSectionId('');
    setIsPrimary(false);
    onOpenChange(false);
  };

  const groupedSections = sections.reduce((acc, section) => {
    const className = section.academic_classes?.class_name || 'Unknown';
    if (!acc[className]) {
      acc[className] = [];
    }
    acc[className].push(section);
    return acc;
  }, {} as Record<string, AcademicSection[]>);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign as Class Teacher</DialogTitle>
          <DialogDescription>
            Assign {getTeacherFullName(teacher)} as class teacher for a section.
          </DialogDescription>
        </DialogHeader>

        {loadingData ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="academic_year">Academic Year *</Label>
              <Select
                value={selectedYearId}
                onValueChange={setSelectedYearId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select academic year" />
                </SelectTrigger>
                <SelectContent>
                  {academicYears.map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.year_name} {year.is_current && '(Current)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="section">Class & Section *</Label>
              <Select
                value={selectedSectionId}
                onValueChange={setSelectedSectionId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select class and section" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(groupedSections).map(([className, secs]) => (
                    <div key={className}>
                      <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
                        {className}
                      </div>
                      {secs.map((section) => (
                        <SelectItem key={section.id} value={section.id}>
                          {className} - {section.section_name}
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_primary"
                checked={isPrimary}
                onCheckedChange={(checked) => setIsPrimary(checked as boolean)}
              />
              <Label htmlFor="is_primary" className="cursor-pointer">
                Primary class teacher
              </Label>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assign
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
