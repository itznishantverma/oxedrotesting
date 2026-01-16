'use client';

import { useState, useEffect } from 'react';
import {
  User,
  Phone,
  MapPin,
  AlertCircle,
  Heart,
  FileText,
  Save,
  X,
  GraduationCap,
  Users,
  ExternalLink,
  Lock,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EditableField, EditFieldGroup } from './EditableField';
import {
  GENDER_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  CATEGORY_OPTIONS,
} from '@/lib/types/students';

interface EnrollmentPermissions {
  canEditCurrent: boolean;
  canEditHistorical: boolean;
  superAdminOnlyFields: string[];
}

interface ParentPermissions {
  lightweightEditableFields: string[];
  canEditFullProfile: boolean;
}

interface StudentEditFormProps {
  student: any;
  viewFields: string[];
  updateFields: string[];
  onSave: (data: any) => Promise<boolean>;
  isSaving: boolean;
  permissions?: {
    isSuperAdmin?: boolean;
    enrollment?: EnrollmentPermissions;
    parents?: ParentPermissions;
  };
}

const ENROLLMENT_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'passed', label: 'Passed' },
  { value: 'failed', label: 'Failed' },
  { value: 'repeat', label: 'Repeat' },
  { value: 'transferred_out', label: 'Transferred Out' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'graduated', label: 'Graduated' },
];

export function StudentEditForm({
  student,
  viewFields,
  updateFields,
  onSave,
  isSaving,
  permissions,
}: StudentEditFormProps) {
  const router = useRouter();
  const isSuperAdmin = permissions?.isSuperAdmin ?? false;

  const [formData, setFormData] = useState<Record<string, any>>({
    first_name: student.first_name || '',
    middle_name: student.middle_name || '',
    last_name: student.last_name || '',
    date_of_birth: student.date_of_birth || '',
    gender: student.gender || '',
    blood_group: student.blood_group || '',
    category: student.category || '',
    nationality: student.nationality || '',
    religion: student.religion || '',
    aadhar_number: student.aadhar_number || '',
    phone: student.phone || '',
    email: student.email || '',
    address_line1: student.address_line1 || '',
    address_line2: student.address_line2 || '',
    city: student.city || '',
    state: student.state || '',
    country: student.country || '',
    pincode: student.pincode || '',
    emergency_contact_name: student.emergency_contact_name || '',
    emergency_contact_phone: student.emergency_contact_phone || '',
    emergency_contact_relation: student.emergency_contact_relation || '',
    medical_conditions: student.medical_conditions || '',
    allergies: student.allergies || '',
    special_needs: student.special_needs || '',
    previous_school: student.previous_school || '',
    previous_class: student.previous_class || '',
    transfer_certificate_number: student.transfer_certificate_number || '',
    birth_certificate_number: student.birth_certificate_number || '',
    admission_number: student.admission_number || '',
  });

  const [enrollmentData, setEnrollmentData] = useState<Record<string, any>>(() => {
    const currentEnrollment = student.current_enrollment || {};
    return {
      id: currentEnrollment.id || '',
      roll_number: currentEnrollment.roll_number || '',
      enrollment_number: currentEnrollment.enrollment_number || '',
      status: currentEnrollment.status || 'active',
      remarks: currentEnrollment.remarks || '',
    };
  });

  const [parentsData, setParentsData] = useState<any[]>(() => {
    return (student.parents || []).map((sp: any) => ({
      id: sp.parent?.id || sp.id,
      student_parent_id: sp.id,
      first_name: sp.parent?.first_name || '',
      last_name: sp.parent?.last_name || '',
      relationship: sp.relationship || '',
      is_primary_contact: sp.is_primary_contact || false,
      phone_primary: sp.parent?.phone_primary || '',
      phone_alternate: sp.parent?.phone_alternate || '',
      personal_email: sp.parent?.personal_email || '',
      office_email: sp.parent?.office_email || '',
    }));
  });

  const [error, setError] = useState<string | null>(null);

  const [showCreateEnrollment, setShowCreateEnrollment] = useState(false);
  const [showChangeClass, setShowChangeClass] = useState(false);
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [newEnrollment, setNewEnrollment] = useState({
    academic_year_id: '',
    class_id: '',
    academic_section_id: '',
    roll_number: '',
  });
  const [classChangeData, setClassChangeData] = useState({
    class_id: '',
    new_section_id: '',
    new_roll_number: '',
    reason: '',
  });
  const [enrollmentLoading, setEnrollmentLoading] = useState(false);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAcademicData = async () => {
      try {
        const [yearsRes, classesRes] = await Promise.all([
          fetch('/api/academic/years'),
          fetch('/api/academic/classes'),
        ]);
        if (yearsRes.ok) {
          const yearsData = await yearsRes.json();
          setAcademicYears(yearsData.data || []);
          const currentYear = yearsData.data?.find((y: any) => y.is_current);
          if (currentYear) {
            setNewEnrollment((prev) => ({
              ...prev,
              academic_year_id: currentYear.id,
            }));
          }
        }
        if (classesRes.ok) {
          const classesData = await classesRes.json();
          setClasses(classesData.data || []);
        }
      } catch (err) {
        console.error('Error fetching academic data:', err);
      }
    };
    fetchAcademicData();
  }, []);

  useEffect(() => {
    const fetchSections = async () => {
      const classId = showCreateEnrollment
        ? newEnrollment.class_id
        : classChangeData.class_id;
      if (!classId) {
        setSections([]);
        return;
      }
      try {
        const res = await fetch(`/api/academic/sections?class_id=${classId}`);
        if (res.ok) {
          const data = await res.json();
          setSections(data.data || []);
        }
      } catch (err) {
        console.error('Error fetching sections:', err);
      }
    };
    fetchSections();
  }, [newEnrollment.class_id, classChangeData.class_id, showCreateEnrollment]);

  const handleFieldChange = (name: string, value: any) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEnrollmentChange = (name: string, value: any) => {
    setEnrollmentData((prev) => ({ ...prev, [name]: value }));
  };

  const handleParentChange = (index: number, field: string, value: any) => {
    setParentsData((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const changedFields: Record<string, any> = {};
    for (const [key, value] of Object.entries(formData)) {
      const originalValue = (student as any)[key];
      if (value !== originalValue && value !== '') {
        changedFields[key] = value;
      } else if (value === '' && originalValue) {
        changedFields[key] = null;
      }
    }

    const payload: Record<string, any> = { ...changedFields };

    if (enrollmentData.id && permissions?.enrollment?.canEditCurrent) {
      const enrollmentChanges: Record<string, any> = { id: enrollmentData.id };
      const original = student.current_enrollment || {};

      if (enrollmentData.roll_number !== (original.roll_number || '')) {
        enrollmentChanges.roll_number = enrollmentData.roll_number ? parseInt(enrollmentData.roll_number) : null;
      }
      if (enrollmentData.status !== (original.status || 'active')) {
        enrollmentChanges.status = enrollmentData.status;
      }
      if (enrollmentData.remarks !== (original.remarks || '')) {
        enrollmentChanges.remarks = enrollmentData.remarks || null;
      }
      if (isSuperAdmin && enrollmentData.enrollment_number !== (original.enrollment_number || '')) {
        enrollmentChanges.enrollment_number = enrollmentData.enrollment_number;
      }

      if (Object.keys(enrollmentChanges).length > 1) {
        payload.enrollment = enrollmentChanges;
      }
    }

    const parentChanges = parentsData.filter((p, idx) => {
      const original = student.parents?.[idx]?.parent || {};
      const originalSP = student.parents?.[idx] || {};
      return (
        p.phone_primary !== (original.phone_primary || '') ||
        p.phone_alternate !== (original.phone_alternate || '') ||
        p.personal_email !== (original.personal_email || '') ||
        p.office_email !== (original.office_email || '') ||
        p.is_primary_contact !== (originalSP.is_primary_contact || false)
      );
    });

    if (parentChanges.length > 0) {
      payload.parents = parentChanges.map((p) => ({
        id: p.id,
        student_parent_id: p.student_parent_id,
        phone_primary: p.phone_primary || null,
        phone_alternate: p.phone_alternate || null,
        personal_email: p.personal_email || null,
        office_email: p.office_email || null,
        is_primary_contact: p.is_primary_contact,
      }));
    }

    if (Object.keys(payload).length === 0) {
      router.push(`/dashboard/students/${student.id}`);
      return;
    }

    const success = await onSave(payload);
    if (!success) {
      setError('Failed to save changes. Please try again.');
    }
  };

  const handleCancel = () => {
    router.push(`/dashboard/students/${student.id}`);
  };

  const handleCreateEnrollment = async () => {
    if (!newEnrollment.academic_year_id || !newEnrollment.academic_section_id) {
      setEnrollmentError('Please select academic year, class, and section');
      return;
    }

    setEnrollmentLoading(true);
    setEnrollmentError(null);

    try {
      const res = await fetch(`/api/students/${student.id}/enrollment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          academic_year_id: newEnrollment.academic_year_id,
          academic_section_id: newEnrollment.academic_section_id,
          roll_number: newEnrollment.roll_number
            ? parseInt(newEnrollment.roll_number)
            : null,
          deactivate_existing: true,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setEnrollmentError(data.error || 'Failed to create enrollment');
        return;
      }

      setShowCreateEnrollment(false);
      router.refresh();
    } catch (err) {
      setEnrollmentError('An error occurred. Please try again.');
    } finally {
      setEnrollmentLoading(false);
    }
  };

  const handleChangeClass = async () => {
    if (!classChangeData.new_section_id) {
      setEnrollmentError('Please select a new section');
      return;
    }

    setEnrollmentLoading(true);
    setEnrollmentError(null);

    try {
      const res = await fetch(`/api/students/${student.id}/enrollment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enrollment_id: student.current_enrollment?.id,
          new_section_id: classChangeData.new_section_id,
          new_roll_number: classChangeData.new_roll_number
            ? parseInt(classChangeData.new_roll_number)
            : null,
          reason: classChangeData.reason || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setEnrollmentError(data.error || 'Failed to change class/section');
        return;
      }

      setShowChangeClass(false);
      router.refresh();
    } catch (err) {
      setEnrollmentError('An error occurred. Please try again.');
    } finally {
      setEnrollmentLoading(false);
    }
  };

  const canEditEnrollment = permissions?.enrollment?.canEditCurrent ?? false;
  const lightweightParentFields = permissions?.parents?.lightweightEditableFields || [];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6">
          <EditFieldGroup
            title="Personal Information"
            icon={<User className="h-4 w-4 text-slate-500" />}
          >
            <EditableField
              name="first_name"
              label="First Name"
              value={formData.first_name}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              required
            />
            <EditableField
              name="middle_name"
              label="Middle Name"
              value={formData.middle_name}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
            <EditableField
              name="last_name"
              label="Last Name"
              value={formData.last_name}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              required
            />
            <EditableField
              name="date_of_birth"
              label="Date of Birth"
              value={formData.date_of_birth}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="date"
              required
            />
            <EditableField
              name="gender"
              label="Gender"
              value={formData.gender}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="select"
              options={GENDER_OPTIONS}
              required
            />
            <EditableField
              name="blood_group"
              label="Blood Group"
              value={formData.blood_group}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="select"
              options={BLOOD_GROUP_OPTIONS}
            />
            <EditableField
              name="category"
              label="Category"
              value={formData.category}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="select"
              options={CATEGORY_OPTIONS}
            />
            <EditableField
              name="religion"
              label="Religion"
              value={formData.religion}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
            <EditableField
              name="nationality"
              label="Nationality"
              value={formData.nationality}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
            <EditableField
              name="aadhar_number"
              label="Aadhar Number"
              value={formData.aadhar_number}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
          </EditFieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <EditFieldGroup
            title="Contact Information"
            icon={<Phone className="h-4 w-4 text-slate-500" />}
          >
            <EditableField
              name="phone"
              label="Phone"
              value={formData.phone}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="tel"
            />
            <EditableField
              name="email"
              label="Email"
              value={formData.email}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="email"
            />
          </EditFieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <EditFieldGroup
            title="Emergency Contact"
            icon={<AlertCircle className="h-4 w-4 text-red-500" />}
          >
            <EditableField
              name="emergency_contact_name"
              label="Contact Name"
              value={formData.emergency_contact_name}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              required
            />
            <EditableField
              name="emergency_contact_phone"
              label="Contact Phone"
              value={formData.emergency_contact_phone}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="tel"
              required
            />
            <EditableField
              name="emergency_contact_relation"
              label="Relation"
              value={formData.emergency_contact_relation}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              required
            />
          </EditFieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <EditFieldGroup
            title="Address"
            icon={<MapPin className="h-4 w-4 text-slate-500" />}
          >
            <EditableField
              name="address_line1"
              label="Address Line 1"
              value={formData.address_line1}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              className="lg:col-span-2"
              required
            />
            <EditableField
              name="address_line2"
              label="Address Line 2"
              value={formData.address_line2}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              className="lg:col-span-2"
            />
            <EditableField
              name="city"
              label="City"
              value={formData.city}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              required
            />
            <EditableField
              name="state"
              label="State"
              value={formData.state}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              required
            />
            <EditableField
              name="country"
              label="Country"
              value={formData.country}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
            <EditableField
              name="pincode"
              label="Pincode"
              value={formData.pincode}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              required
            />
          </EditFieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <EditFieldGroup
            title="Medical Information"
            icon={<Heart className="h-4 w-4 text-red-500" />}
          >
            <EditableField
              name="medical_conditions"
              label="Medical Conditions"
              value={formData.medical_conditions}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="textarea"
              className="lg:col-span-3"
            />
            <EditableField
              name="allergies"
              label="Allergies"
              value={formData.allergies}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="textarea"
              className="lg:col-span-3"
            />
            <EditableField
              name="special_needs"
              label="Special Needs"
              value={formData.special_needs}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              type="textarea"
              className="lg:col-span-3"
            />
          </EditFieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <EditFieldGroup
            title="Transfer & Documents"
            icon={<FileText className="h-4 w-4 text-slate-500" />}
          >
            <EditableField
              name="previous_school"
              label="Previous School"
              value={formData.previous_school}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
              className="lg:col-span-2"
            />
            <EditableField
              name="previous_class"
              label="Previous Class"
              value={formData.previous_class}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
            <EditableField
              name="transfer_certificate_number"
              label="Transfer Certificate Number"
              value={formData.transfer_certificate_number}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
            <EditableField
              name="birth_certificate_number"
              label="Birth Certificate Number"
              value={formData.birth_certificate_number}
              onChange={handleFieldChange}
              viewFields={viewFields}
              updateFields={updateFields}
            />
            {isSuperAdmin && (
              <div className="space-y-2">
                <Label htmlFor="admission_number" className="flex items-center gap-2">
                  Admission Number
                  <Badge variant="outline" className="text-xs">Superadmin</Badge>
                </Label>
                <Input
                  id="admission_number"
                  value={formData.admission_number}
                  onChange={(e) => handleFieldChange('admission_number', e.target.value)}
                />
              </div>
            )}
          </EditFieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-slate-500" />
                <h3 className="font-semibold text-base">
                  {student.current_enrollment ? 'Current Enrollment' : 'Enrollment'}
                </h3>
              </div>
              {student.current_enrollment ? (
                <div className="flex items-center gap-2">
                  {isSuperAdmin && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowChangeClass(true)}
                      className="gap-1"
                    >
                      <ArrowRight className="h-3 w-3" />
                      Change Class
                    </Button>
                  )}
                  {!canEditEnrollment && (
                    <Badge variant="secondary" className="gap-1">
                      <Lock className="h-3 w-3" />
                      View Only
                    </Badge>
                  )}
                </div>
              ) : (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => setShowCreateEnrollment(true)}
                  className="gap-1"
                >
                  <Plus className="h-3 w-3" />
                  Create Enrollment
                </Button>
              )}
            </div>

            {student.current_enrollment ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Class</Label>
                  <div className="h-10 px-3 py-2 border rounded-md bg-slate-50 text-sm">
                    {student.current_enrollment.academic_sections?.academic_classes?.class_name || '-'}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-muted-foreground">Section</Label>
                  <div className="h-10 px-3 py-2 border rounded-md bg-slate-50 text-sm">
                    {student.current_enrollment.academic_sections?.section_name || '-'}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="roll_number">Roll Number</Label>
                  <Input
                    id="roll_number"
                    type="number"
                    value={enrollmentData.roll_number}
                    onChange={(e) => handleEnrollmentChange('roll_number', e.target.value)}
                    disabled={!canEditEnrollment}
                    className={!canEditEnrollment ? 'bg-slate-50' : ''}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="enrollment_status">Status</Label>
                  <select
                    id="enrollment_status"
                    value={enrollmentData.status}
                    onChange={(e) => handleEnrollmentChange('status', e.target.value)}
                    disabled={!canEditEnrollment}
                    className={`w-full h-10 px-3 border rounded-md text-sm ${!canEditEnrollment ? 'bg-slate-50' : 'bg-white'}`}
                  >
                    {ENROLLMENT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {isSuperAdmin && (
                  <div className="space-y-2">
                    <Label htmlFor="enrollment_number" className="flex items-center gap-2">
                      Enrollment Number
                      <Badge variant="outline" className="text-xs">Superadmin</Badge>
                    </Label>
                    <Input
                      id="enrollment_number"
                      value={enrollmentData.enrollment_number}
                      onChange={(e) => handleEnrollmentChange('enrollment_number', e.target.value)}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <GraduationCap className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No active enrollment found for this student.</p>
                <p className="text-sm mt-1">
                  Click &quot;Create Enrollment&quot; to add this student to a class.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showCreateEnrollment} onOpenChange={setShowCreateEnrollment}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Enrollment</DialogTitle>
            <DialogDescription>
              Enroll this student in a class for the selected academic year.
            </DialogDescription>
          </DialogHeader>

          {enrollmentError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{enrollmentError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Academic Year</Label>
              <Select
                value={newEnrollment.academic_year_id}
                onValueChange={(value) =>
                  setNewEnrollment((prev) => ({ ...prev, academic_year_id: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select academic year" />
                </SelectTrigger>
                <SelectContent>
                  {academicYears.map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.year_name}
                      {year.is_current && ' (Current)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Class</Label>
              <Select
                value={newEnrollment.class_id}
                onValueChange={(value) =>
                  setNewEnrollment((prev) => ({
                    ...prev,
                    class_id: value,
                    academic_section_id: '',
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.class_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Section</Label>
              <Select
                value={newEnrollment.academic_section_id}
                onValueChange={(value) =>
                  setNewEnrollment((prev) => ({ ...prev, academic_section_id: value }))
                }
                disabled={!newEnrollment.class_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select section" />
                </SelectTrigger>
                <SelectContent>
                  {sections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {section.section_name}
                      {section.max_capacity && ` (Capacity: ${section.max_capacity})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Roll Number (Optional)</Label>
              <Input
                type="number"
                value={newEnrollment.roll_number}
                onChange={(e) =>
                  setNewEnrollment((prev) => ({ ...prev, roll_number: e.target.value }))
                }
                placeholder="Enter roll number"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreateEnrollment(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateEnrollment}
              disabled={enrollmentLoading}
            >
              {enrollmentLoading ? 'Creating...' : 'Create Enrollment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showChangeClass} onOpenChange={setShowChangeClass}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Class / Section</DialogTitle>
            <DialogDescription>
              Move this student to a different class or section. This change will be
              recorded in the audit log.
            </DialogDescription>
          </DialogHeader>

          {enrollmentError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{enrollmentError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="text-sm text-muted-foreground">Current:</p>
              <p className="font-medium">
                {student.current_enrollment?.academic_sections?.academic_classes?.class_name} -{' '}
                {student.current_enrollment?.academic_sections?.section_name}
              </p>
            </div>

            <div className="space-y-2">
              <Label>New Class</Label>
              <Select
                value={classChangeData.class_id}
                onValueChange={(value) =>
                  setClassChangeData((prev) => ({
                    ...prev,
                    class_id: value,
                    new_section_id: '',
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select new class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.class_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>New Section</Label>
              <Select
                value={classChangeData.new_section_id}
                onValueChange={(value) =>
                  setClassChangeData((prev) => ({ ...prev, new_section_id: value }))
                }
                disabled={!classChangeData.class_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select new section" />
                </SelectTrigger>
                <SelectContent>
                  {sections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {section.section_name}
                      {section.max_capacity && ` (Capacity: ${section.max_capacity})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>New Roll Number (Optional)</Label>
              <Input
                type="number"
                value={classChangeData.new_roll_number}
                onChange={(e) =>
                  setClassChangeData((prev) => ({
                    ...prev,
                    new_roll_number: e.target.value,
                  }))
                }
                placeholder="Leave empty to keep current"
              />
            </div>

            <div className="space-y-2">
              <Label>Reason for Change</Label>
              <Input
                value={classChangeData.reason}
                onChange={(e) =>
                  setClassChangeData((prev) => ({ ...prev, reason: e.target.value }))
                }
                placeholder="e.g., Promoted, Transfer request"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowChangeClass(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleChangeClass}
              disabled={enrollmentLoading}
            >
              {enrollmentLoading ? 'Updating...' : 'Change Class'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {parentsData.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-500" />
                  <h3 className="font-semibold text-base">Parents / Guardians</h3>
                </div>
                {permissions?.parents?.canEditFullProfile && (
                  <Link href="/dashboard/parents">
                    <Button variant="outline" size="sm" className="gap-2">
                      <ExternalLink className="h-3 w-3" />
                      Full Parent Management
                    </Button>
                  </Link>
                )}
              </div>

              <p className="text-sm text-muted-foreground">
                Quick edit contact information below. For full profile edits, use the Parent Management page.
              </p>

              <div className="space-y-6">
                {parentsData.map((parent, idx) => (
                  <div key={parent.id || idx} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">
                          {parent.first_name} {parent.last_name}
                        </p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {parent.relationship}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Label htmlFor={`primary-${idx}`} className="text-sm">
                          Primary Contact
                        </Label>
                        <Switch
                          id={`primary-${idx}`}
                          checked={parent.is_primary_contact}
                          onCheckedChange={(checked) =>
                            handleParentChange(idx, 'is_primary_contact', checked)
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {lightweightParentFields.includes('phone_primary') && (
                        <div className="space-y-2">
                          <Label htmlFor={`phone_primary-${idx}`}>Primary Phone</Label>
                          <Input
                            id={`phone_primary-${idx}`}
                            type="tel"
                            value={parent.phone_primary}
                            onChange={(e) =>
                              handleParentChange(idx, 'phone_primary', e.target.value)
                            }
                          />
                        </div>
                      )}
                      {lightweightParentFields.includes('phone_alternate') && (
                        <div className="space-y-2">
                          <Label htmlFor={`phone_alternate-${idx}`}>Alternate Phone</Label>
                          <Input
                            id={`phone_alternate-${idx}`}
                            type="tel"
                            value={parent.phone_alternate}
                            onChange={(e) =>
                              handleParentChange(idx, 'phone_alternate', e.target.value)
                            }
                          />
                        </div>
                      )}
                      {lightweightParentFields.includes('personal_email') && (
                        <div className="space-y-2">
                          <Label htmlFor={`personal_email-${idx}`}>Personal Email</Label>
                          <Input
                            id={`personal_email-${idx}`}
                            type="email"
                            value={parent.personal_email}
                            onChange={(e) =>
                              handleParentChange(idx, 'personal_email', e.target.value)
                            }
                          />
                        </div>
                      )}
                      {lightweightParentFields.includes('office_email') && (
                        <div className="space-y-2">
                          <Label htmlFor={`office_email-${idx}`}>Office Email</Label>
                          <Input
                            id={`office_email-${idx}`}
                            type="email"
                            value={parent.office_email}
                            onChange={(e) =>
                              handleParentChange(idx, 'office_email', e.target.value)
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-end gap-4 sticky bottom-0 bg-slate-50 py-4 border-t">
        <Button type="button" variant="outline" onClick={handleCancel}>
          <X className="h-4 w-4 mr-2" />
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}
