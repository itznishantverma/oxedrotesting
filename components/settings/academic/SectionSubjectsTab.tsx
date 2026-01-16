'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import {
  BookOpen,
  Plus,
  Settings,
  Trash2,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

interface AcademicYear {
  id: string;
  year_name: string;
  is_current: boolean;
}

interface AcademicClass {
  id: string;
  class_name: string;
  class_code: string;
  display_order: number;
}

interface AcademicSection {
  id: string;
  section_name: string;
  section_code: string;
  class_id: string;
  academic_classes: AcademicClass;
}

interface Subject {
  id: string;
  subject_code: string;
  subject_name: string;
  subject_type: string;
}

interface SectionSubject {
  id: string;
  section_id: string;
  subject_id: string;
  academic_year_id: string;
  periods_per_week: number;
  is_mandatory: boolean;
  is_active: boolean;
  subjects: Subject;
  academic_sections: {
    id: string;
    section_name: string;
    academic_classes: AcademicClass;
  };
}

interface SubjectSelection {
  subject_id: string;
  selected: boolean;
  periods_per_week: number;
  is_mandatory: boolean;
}

export function SectionSubjectsTab() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<AcademicClass[]>([]);
  const [sections, setSections] = useState<AcademicSection[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sectionSubjects, setSectionSubjects] = useState<SectionSubject[]>([]);

  const [selectedYearId, setSelectedYearId] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [expandedClasses, setExpandedClasses] = useState<Set<string>>(new Set());

  const [manageDialogOpen, setManageDialogOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState<AcademicSection | null>(null);
  const [subjectSelections, setSubjectSelections] = useState<Map<string, SubjectSelection>>(new Map());

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedYearId) {
      fetchSectionSubjects();
    }
  }, [selectedYearId]);

  const fetchInitialData = async () => {
    try {
      const [yearsRes, classesRes, sectionsRes, subjectsRes] = await Promise.all([
        fetch('/api/academic/years'),
        fetch('/api/academic/classes'),
        fetch('/api/academic/sections'),
        fetch('/api/subjects'),
      ]);

      const yearsData = await yearsRes.json();
      const classesData = await classesRes.json();
      const sectionsData = await sectionsRes.json();
      const subjectsData = await subjectsRes.json();

      if (yearsData.data) {
        setYears(yearsData.data);
        const currentYear = yearsData.data.find((y: AcademicYear) => y.is_current);
        if (currentYear) {
          setSelectedYearId(currentYear.id);
        } else if (yearsData.data.length > 0) {
          setSelectedYearId(yearsData.data[0].id);
        }
      }
      if (classesData.data) setClasses(classesData.data);
      if (sectionsData.data) setSections(sectionsData.data);
      if (subjectsData.data) setSubjects(subjectsData.data);
    } catch (error) {
      console.error('Error fetching initial data:', error);
      toast({ title: 'Error', description: 'Failed to load data', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const fetchSectionSubjects = async () => {
    if (!selectedYearId) return;

    try {
      const response = await fetch(
        `/api/section-subjects?academic_year_id=${selectedYearId}&active_only=true`
      );
      const data = await response.json();
      if (data.data) {
        setSectionSubjects(data.data);
      }
    } catch (error) {
      console.error('Error fetching section subjects:', error);
    }
  };

  const getSectionSubjectCount = (sectionId: string) => {
    return sectionSubjects.filter((ss) => ss.section_id === sectionId).length;
  };

  const getSectionSubjectsList = (sectionId: string) => {
    return sectionSubjects
      .filter((ss) => ss.section_id === sectionId)
      .map((ss) => ss.subjects);
  };

  const toggleClass = (classId: string) => {
    const newExpanded = new Set(expandedClasses);
    if (newExpanded.has(classId)) {
      newExpanded.delete(classId);
    } else {
      newExpanded.add(classId);
    }
    setExpandedClasses(newExpanded);
  };

  const openManageDialog = (section: AcademicSection) => {
    setSelectedSection(section);

    const existingSubjects = sectionSubjects.filter(
      (ss) => ss.section_id === section.id
    );
    const existingMap = new Map(
      existingSubjects.map((ss) => [
        ss.subject_id,
        {
          subject_id: ss.subject_id,
          selected: true,
          periods_per_week: ss.periods_per_week,
          is_mandatory: ss.is_mandatory,
        },
      ])
    );

    const newSelections = new Map<string, SubjectSelection>();
    subjects.forEach((subject) => {
      const existing = existingMap.get(subject.id);
      newSelections.set(subject.id, existing || {
        subject_id: subject.id,
        selected: false,
        periods_per_week: 4,
        is_mandatory: true,
      });
    });

    setSubjectSelections(newSelections);
    setManageDialogOpen(true);
  };

  const handleSubjectToggle = (subjectId: string, checked: boolean) => {
    const newSelections = new Map(subjectSelections);
    const current = newSelections.get(subjectId);
    if (current) {
      newSelections.set(subjectId, { ...current, selected: checked });
      setSubjectSelections(newSelections);
    }
  };

  const handlePeriodsChange = (subjectId: string, periods: number) => {
    const newSelections = new Map(subjectSelections);
    const current = newSelections.get(subjectId);
    if (current) {
      newSelections.set(subjectId, { ...current, periods_per_week: periods });
      setSubjectSelections(newSelections);
    }
  };

  const handleMandatoryChange = (subjectId: string, mandatory: boolean) => {
    const newSelections = new Map(subjectSelections);
    const current = newSelections.get(subjectId);
    if (current) {
      newSelections.set(subjectId, { ...current, is_mandatory: mandatory });
      setSubjectSelections(newSelections);
    }
  };

  const handleSaveSubjects = async () => {
    if (!selectedSection || !selectedYearId) return;

    setSaving(true);

    try {
      const existingSubjectIds = new Set(
        sectionSubjects
          .filter((ss) => ss.section_id === selectedSection.id)
          .map((ss) => ss.subject_id)
      );

      const selectedSubjects = Array.from(subjectSelections.values()).filter(
        (s) => s.selected
      );
      const newSubjectIds = new Set(selectedSubjects.map((s) => s.subject_id));

      const toAdd = selectedSubjects.filter(
        (s) => !existingSubjectIds.has(s.subject_id)
      );
      const toRemove = Array.from(existingSubjectIds).filter(
        (id) => !newSubjectIds.has(id)
      );

      if (toRemove.length > 0) {
        const deleteResponse = await fetch('/api/section-subjects/bulk', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            section_id: selectedSection.id,
            academic_year_id: selectedYearId,
            subject_ids: toRemove,
          }),
        });

        const deleteResult = await deleteResponse.json();
        if (deleteResult.blocked_subjects?.length > 0) {
          toast({
            title: 'Warning',
            description: `${deleteResult.blocked_subjects.length} subject(s) could not be removed because they have teacher assignments`,
            variant: 'destructive',
          });
        }
      }

      if (toAdd.length > 0) {
        const addResponse = await fetch('/api/section-subjects/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            section_id: selectedSection.id,
            academic_year_id: selectedYearId,
            subjects: toAdd.map((s) => ({
              subject_id: s.subject_id,
              periods_per_week: s.periods_per_week,
              is_mandatory: s.is_mandatory,
            })),
          }),
        });

        const addResult = await addResponse.json();
        if (addResult.summary?.failed > 0) {
          toast({
            title: 'Partial Success',
            description: `${addResult.summary.succeeded} subject(s) added, ${addResult.summary.failed} failed`,
            variant: 'destructive',
          });
        }
      }

      await fetchSectionSubjects();
      setManageDialogOpen(false);

      toast({
        title: 'Success',
        description: 'Section subjects updated successfully',
      });
    } catch (error) {
      console.error('Error saving subjects:', error);
      toast({
        title: 'Error',
        description: 'Failed to save subjects',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const groupedSubjects = subjects.reduce((acc, subject) => {
    const type = subject.subject_type || 'other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(subject);
    return acc;
  }, {} as Record<string, Subject[]>);

  const subjectTypeLabels: Record<string, string> = {
    core: 'Core Subjects',
    language: 'Languages',
    elective: 'Elective Subjects',
    optional: 'Optional Subjects',
    co_curricular: 'Co-curricular Activities',
    other: 'Other',
  };

  const filteredClasses = selectedClassId === 'all'
    ? classes
    : classes.filter((c) => c.id === selectedClassId);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Section Subjects
              </CardTitle>
              <CardDescription>
                Configure which subjects are taught in each section
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Select value={selectedYearId} onValueChange={setSelectedYearId}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Academic Year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.year_name} {year.is_current && '(Current)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Filter by class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.class_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!selectedYearId ? (
            <div className="text-center py-8 text-muted-foreground">
              Please select an academic year
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No classes configured
            </div>
          ) : (
            <div className="space-y-2">
              {filteredClasses.map((cls) => {
                const classSections = sections.filter(
                  (s) => s.academic_classes?.id === cls.id || s.class_id === cls.id
                );
                const isExpanded = expandedClasses.has(cls.id);

                return (
                  <div key={cls.id} className="border rounded-lg">
                    <button
                      onClick={() => toggleClass(cls.id)}
                      className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                        <span className="font-medium">{cls.class_name}</span>
                        <Badge variant="secondary" className="ml-2">
                          {classSections.length} section(s)
                        </Badge>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t">
                        {classSections.length === 0 ? (
                          <div className="p-4 text-center text-sm text-muted-foreground">
                            No sections in this class
                          </div>
                        ) : (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Section</TableHead>
                                <TableHead>Subjects Configured</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {classSections.map((section) => {
                                const subjectCount = getSectionSubjectCount(section.id);
                                const sectionSubjectsList = getSectionSubjectsList(section.id);

                                return (
                                  <TableRow key={section.id}>
                                    <TableCell className="font-medium">
                                      {section.section_name}
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex flex-wrap gap-1">
                                        {subjectCount === 0 ? (
                                          <span className="text-muted-foreground text-sm">
                                            No subjects configured
                                          </span>
                                        ) : (
                                          <>
                                            {sectionSubjectsList.slice(0, 5).map((subject) => (
                                              <Badge
                                                key={subject.id}
                                                variant="outline"
                                                className="text-xs"
                                              >
                                                {subject.subject_code}
                                              </Badge>
                                            ))}
                                            {subjectCount > 5 && (
                                              <Badge variant="secondary" className="text-xs">
                                                +{subjectCount - 5} more
                                              </Badge>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="gap-1"
                                        onClick={() => openManageDialog(section)}
                                      >
                                        <Settings className="h-3 w-3" />
                                        Manage
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={manageDialogOpen} onOpenChange={setManageDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              Manage Subjects - {selectedSection?.academic_classes?.class_name}{' '}
              {selectedSection?.section_name}
            </DialogTitle>
            <DialogDescription>
              Select which subjects are taught in this section and configure periods per week
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-6">
              {Object.entries(groupedSubjects).map(([type, typeSubjects]) => (
                <div key={type}>
                  <h4 className="font-medium text-sm text-muted-foreground mb-3">
                    {subjectTypeLabels[type] || type}
                  </h4>
                  <div className="space-y-2">
                    {typeSubjects.map((subject) => {
                      const selection = subjectSelections.get(subject.id);
                      if (!selection) return null;

                      return (
                        <div
                          key={subject.id}
                          className={`flex items-center justify-between p-3 rounded-lg border ${
                            selection.selected ? 'bg-blue-50 border-blue-200' : 'bg-muted/30'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={selection.selected}
                              onCheckedChange={(checked) =>
                                handleSubjectToggle(subject.id, checked as boolean)
                              }
                            />
                            <div>
                              <p className="font-medium text-sm">{subject.subject_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {subject.subject_code}
                              </p>
                            </div>
                          </div>

                          {selection.selected && (
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-2">
                                <Label className="text-xs whitespace-nowrap">
                                  Periods/Week
                                </Label>
                                <Input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={selection.periods_per_week}
                                  onChange={(e) =>
                                    handlePeriodsChange(
                                      subject.id,
                                      parseInt(e.target.value) || 4
                                    )
                                  }
                                  className="w-16 h-8 text-sm"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  checked={selection.is_mandatory}
                                  onCheckedChange={(checked) =>
                                    handleMandatoryChange(subject.id, checked as boolean)
                                  }
                                />
                                <Label className="text-xs">Mandatory</Label>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <Separator className="my-4" />
                </div>
              ))}
            </div>
          </ScrollArea>

          <DialogFooter>
            <div className="flex items-center justify-between w-full">
              <p className="text-sm text-muted-foreground">
                {Array.from(subjectSelections.values()).filter((s) => s.selected).length}{' '}
                subject(s) selected
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setManageDialogOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveSubjects} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
