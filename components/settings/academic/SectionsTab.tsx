'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Plus } from 'lucide-react';

interface AcademicClass {
  id: string;
  class_name: string;
  class_code: string;
}

interface AcademicSection {
  id: string;
  section_name: string;
  section_code: string;
  max_capacity: number;
  is_active: boolean;
  academic_classes: AcademicClass;
}

export function SectionsTab() {
  const [sections, setSections] = useState<AcademicSection[]>([]);
  const [classes, setClasses] = useState<AcademicClass[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [sectionsRes, classesRes] = await Promise.all([
        fetch('/api/academic/sections'),
        fetch('/api/academic/classes'),
      ]);
      const sectionsData = await sectionsRes.json();
      const classesData = await classesRes.json();

      if (sectionsData.data) {
        setSections(sectionsData.data);
      }
      if (classesData.data) {
        setClasses(classesData.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSections = selectedClass === 'all'
    ? sections
    : sections.filter((s) => s.academic_classes?.id === selectedClass);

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
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Sections
            </CardTitle>
            <CardDescription>
              Manage sections within each class
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-[180px]">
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
            <Button disabled className="gap-2">
              <Plus className="h-4 w-4" />
              Add Section
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredSections.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {selectedClass === 'all'
              ? 'No sections configured'
              : 'No sections in this class'}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Section Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSections.map((section) => (
                <TableRow key={section.id}>
                  <TableCell className="font-medium">
                    {section.academic_classes?.class_name || '-'}
                  </TableCell>
                  <TableCell>{section.section_name}</TableCell>
                  <TableCell>
                    <code className="px-2 py-1 bg-muted rounded text-sm">
                      {section.section_code}
                    </code>
                  </TableCell>
                  <TableCell>{section.max_capacity}</TableCell>
                  <TableCell>
                    <Badge variant={section.is_active ? 'default' : 'secondary'}>
                      {section.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
