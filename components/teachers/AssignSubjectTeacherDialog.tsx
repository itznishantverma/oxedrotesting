'use client';

import { useState, useEffect, useCallback } from 'react';
import { Loader2, Plus, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { TeacherWithDetails, getTeacherFullName, Subject } from '@/lib/types/teachers';

interface AcademicYear {
  id: string;
  year_name: string;
  is_current: boolean;
}

interface AcademicClass {
  id: string;
  class_name: string;
  display_order: number;
}

interface AcademicSection {
  id: string;
  section_name: string;
  class_id: string;
  academic_classes: AcademicClass;
}

interface AvailableSubject {
  subject_id: string;
  subject_code: string;
  subject_name: string;
  subject_type: string;
  periods_per_week: number;
  is_mandatory: boolean;
  has_teacher_assigned: boolean;
}

interface AssignmentRow {
  id: string;
  section_id: string;
  subject_id: string;
  periods_per_week: number;
  error?: string;
}

interface AssignSubjectTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: TeacherWithDetails;
  onSuccess: () => void;
}

let rowIdCounter = 0;
const generateRowId = () => `row-${++rowIdCounter}`;

export function AssignSubjectTeacherDialog({
  open,
  onOpenChange,
  teacher,
  onSuccess,
}: AssignSubjectTeacherDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [sections, setSections] = useState<AcademicSection[]>([]);
  const [selectedYearId, setSelectedYearId] = useState('');

  const [rows, setRows] = useState<AssignmentRow[]>([]);
  const [availableSubjectsCache, setAvailableSubjectsCache] = useState<
    Map<string, AvailableSubject[]>
  >(new Map());
  const [loadingSubjects, setLoadingSubjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) {
      fetchInitialData();
      setRows([{ id: generateRowId(), section_id: '', subject_id: '', periods_per_week: 4 }]);
      setAvailableSubjectsCache(new Map());
    }
  }, [open]);

  const fetchInitialData = async () => {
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
        } else if (yearsData.data?.length > 0) {
          setSelectedYearId(yearsData.data[0].id);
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

  const fetchAvailableSubjects = useCallback(
    async (sectionId: string) => {
      if (!sectionId || !selectedYearId) return;

      const cacheKey = `${sectionId}-${selectedYearId}`;
      if (availableSubjectsCache.has(cacheKey)) return;

      setLoadingSubjects((prev) => new Set(prev).add(sectionId));

      try {
        const response = await fetch(
          `/api/section-subjects/available?section_id=${sectionId}&academic_year_id=${selectedYearId}`
        );
        if (response.ok) {
          const data = await response.json();
          setAvailableSubjectsCache((prev) => {
            const newCache = new Map(prev);
            newCache.set(cacheKey, data.data || []);
            return newCache;
          });
        }
      } catch (error) {
        console.error('Error fetching available subjects:', error);
      } finally {
        setLoadingSubjects((prev) => {
          const newSet = new Set(prev);
          newSet.delete(sectionId);
          return newSet;
        });
      }
    },
    [selectedYearId, availableSubjectsCache]
  );

  const getAvailableSubjectsForSection = (sectionId: string): AvailableSubject[] => {
    if (!sectionId || !selectedYearId) return [];
    const cacheKey = `${sectionId}-${selectedYearId}`;
    return availableSubjectsCache.get(cacheKey) || [];
  };

  const handleSectionChange = (rowId: string, sectionId: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? { ...row, section_id: sectionId, subject_id: '', periods_per_week: 4, error: undefined }
          : row
      )
    );

    if (sectionId) {
      fetchAvailableSubjects(sectionId);
    }
  };

  const handleSubjectChange = (rowId: string, subjectId: string) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;

        const availableSubjects = getAvailableSubjectsForSection(row.section_id);
        const selectedSubject = availableSubjects.find((s) => s.subject_id === subjectId);
        const periods = selectedSubject?.periods_per_week ?? 4;

        return { ...row, subject_id: subjectId, periods_per_week: periods, error: undefined };
      })
    );
  };

  const handlePeriodsChange = (rowId: string, periods: number) => {
    setRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, periods_per_week: periods } : row))
    );
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: generateRowId(), section_id: '', subject_id: '', periods_per_week: 4 },
    ]);
  };

  const removeRow = (rowId: string) => {
    setRows((prev) => {
      const filtered = prev.filter((row) => row.id !== rowId);
      if (filtered.length === 0) {
        return [{ id: generateRowId(), section_id: '', subject_id: '', periods_per_week: 4 }];
      }
      return filtered;
    });
  };

  const validateRows = (): boolean => {
    let hasErrors = false;
    const seenCombinations = new Set<string>();

    const newRows = rows.map((row) => {
      if (!row.section_id || !row.subject_id) {
        return { ...row, error: 'Please select both section and subject' };
      }

      const key = `${row.section_id}-${row.subject_id}`;
      if (seenCombinations.has(key)) {
        hasErrors = true;
        return { ...row, error: 'Duplicate section-subject combination' };
      }
      seenCombinations.add(key);

      return { ...row, error: undefined };
    });

    setRows(newRows);
    return !hasErrors && !newRows.some((r) => r.error);
  };

  const handleSubmit = async () => {
    if (!validateRows()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form',
        variant: 'destructive',
      });
      return;
    }

    const validRows = rows.filter((r) => r.section_id && r.subject_id);
    if (validRows.length === 0) {
      toast({
        title: 'No Assignments',
        description: 'Please add at least one assignment',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/subject-teachers/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacher_id: teacher.id,
          academic_year_id: selectedYearId,
          assignments: validRows.map((row) => ({
            section_id: row.section_id,
            subject_id: row.subject_id,
            periods_per_week: row.periods_per_week,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to assign subjects');
      }

      if (result.summary.failed > 0) {
        const updatedRows = [...rows];
        result.results.forEach((res: any, index: number) => {
          if (!res.success && updatedRows[index]) {
            updatedRows[index].error = res.error;
          }
        });
        setRows(updatedRows);

        toast({
          title: 'Partial Success',
          description: `${result.summary.succeeded} assignment(s) created, ${result.summary.failed} failed`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Success',
          description: `${result.summary.succeeded} subject assignment(s) created successfully`,
        });
        onSuccess();
        handleClose();
      }
    } catch (error: any) {
      console.error('Error assigning subjects:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to assign subjects',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRows([]);
    setSelectedYearId('');
    setAvailableSubjectsCache(new Map());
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

  const sortedClassNames = Object.keys(groupedSections).sort((a, b) => {
    const orderA =
      sections.find((s) => s.academic_classes?.class_name === a)?.academic_classes?.display_order ??
      999;
    const orderB =
      sections.find((s) => s.academic_classes?.class_name === b)?.academic_classes?.display_order ??
      999;
    return orderA - orderB;
  });

  const validRowCount = rows.filter((r) => r.section_id && r.subject_id && !r.error).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Assign Subjects to {getTeacherFullName(teacher)}</DialogTitle>
          <DialogDescription>
            Assign multiple subjects to this teacher in one go. Select the academic year, then add
            sections and subjects.
          </DialogDescription>
        </DialogHeader>

        {loadingData ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="space-y-2 pb-4 border-b">
              <Label htmlFor="academic_year">Academic Year</Label>
              <Select value={selectedYearId} onValueChange={setSelectedYearId}>
                <SelectTrigger className="w-[200px]">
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

            <ScrollArea className="max-h-[400px] pr-4">
              <div className="space-y-3">
                {rows.map((row, index) => {
                  const availableSubjects = getAvailableSubjectsForSection(row.section_id);
                  const isLoadingSubjects = loadingSubjects.has(row.section_id);
                  const section = sections.find((s) => s.id === row.section_id);

                  return (
                    <div
                      key={row.id}
                      className={`p-4 rounded-lg border ${
                        row.error ? 'border-red-300 bg-red-50' : 'bg-muted/30'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">
                              Class & Section
                            </Label>
                            <Select
                              value={row.section_id}
                              onValueChange={(value) => handleSectionChange(row.id, value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select section" />
                              </SelectTrigger>
                              <SelectContent>
                                {sortedClassNames.map((className) => (
                                  <div key={className}>
                                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
                                      {className}
                                    </div>
                                    {groupedSections[className].map((sec) => (
                                      <SelectItem key={sec.id} value={sec.id}>
                                        {className} - {sec.section_name}
                                      </SelectItem>
                                    ))}
                                  </div>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Subject</Label>
                            <Select
                              value={row.subject_id}
                              onValueChange={(value) => handleSubjectChange(row.id, value)}
                              disabled={!row.section_id || isLoadingSubjects}
                            >
                              <SelectTrigger>
                                {isLoadingSubjects ? (
                                  <div className="flex items-center gap-2">
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    <span>Loading...</span>
                                  </div>
                                ) : (
                                  <SelectValue
                                    placeholder={
                                      !row.section_id
                                        ? 'Select section first'
                                        : availableSubjects.length === 0
                                        ? 'No subjects configured'
                                        : 'Select subject'
                                    }
                                  />
                                )}
                              </SelectTrigger>
                              <SelectContent>
                                {availableSubjects.length === 0 ? (
                                  <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                                    No subjects configured for this section.
                                    <br />
                                    <span className="text-xs">
                                      Add subjects in Academic Settings first.
                                    </span>
                                  </div>
                                ) : (
                                  availableSubjects.map((subject) => (
                                    <SelectItem
                                      key={subject.subject_id}
                                      value={subject.subject_id}
                                      disabled={subject.has_teacher_assigned}
                                    >
                                      <div className="flex items-center justify-between gap-2 w-full">
                                        <span>
                                          {subject.subject_name} ({subject.subject_code})
                                        </span>
                                        {subject.has_teacher_assigned && (
                                          <span className="text-xs text-muted-foreground">
                                            (Assigned)
                                          </span>
                                        )}
                                      </div>
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Periods/Week</Label>
                            <Input
                              type="number"
                              min={1}
                              max={20}
                              value={row.periods_per_week}
                              onChange={(e) =>
                                handlePeriodsChange(row.id, parseInt(e.target.value) || 4)
                              }
                              className="h-10"
                            />
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="mt-5 text-muted-foreground hover:text-red-600"
                          onClick={() => removeRow(row.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      {row.error && (
                        <div className="mt-2 flex items-center gap-2 text-sm text-red-600">
                          <AlertCircle className="h-4 w-4" />
                          {row.error}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            <Button
              type="button"
              variant="outline"
              className="w-full mt-2"
              onClick={addRow}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Another Assignment
            </Button>
          </>
        )}

        <DialogFooter className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {validRowCount} valid assignment(s)
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading || validRowCount === 0}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Assigning...
                </>
              ) : (
                `Assign ${validRowCount} Subject${validRowCount !== 1 ? 's' : ''}`
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
