'use client';

import { useState, useEffect } from 'react';
import { Loader2, Lock, AlertCircle, User, Phone, MapPin, Heart, FileText, GraduationCap, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  GENDER_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  CATEGORY_OPTIONS,
} from '@/lib/types/students';
import { format, parseISO, isValid } from 'date-fns';

interface EnrollmentPermissions {
  canEditCurrent: boolean;
  canEditHistorical: boolean;
  superAdminOnlyFields: string[];
}

interface ParentPermissions {
  lightweightEditableFields: string[];
  canEditFullProfile: boolean;
}

interface StudentEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: any;
  permissions: {
    canUpdate: boolean;
    viewFields: string[];
    updateFields: string[];
    isSuperAdmin?: boolean;
    enrollment?: EnrollmentPermissions;
    parents?: ParentPermissions;
  };
  onSuccess: () => void;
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

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'date' | 'textarea' | 'select';
  options?: { value: string; label: string }[];
  required?: boolean;
  className?: string;
}

function EditableDialogField({
  name,
  label,
  value,
  onChange,
  viewFields,
  updateFields,
  type = 'text',
  options = [],
  required,
}: {
  name: string;
  label: string;
  value: any;
  onChange: (value: any) => void;
  viewFields: string[];
  updateFields: string[];
  type?: 'text' | 'email' | 'tel' | 'date' | 'textarea' | 'select';
  options?: { value: string; label: string }[];
  required?: boolean;
}) {
  const canView = viewFields.includes('*') || viewFields.includes(name);
  const canEdit = updateFields.includes('*') || updateFields.includes(name);

  if (!canView) {
    return (
      <div className="space-y-2">
        <Label className="text-muted-foreground text-sm">{label}</Label>
        <div className="flex items-center gap-2 h-9 px-3 border rounded-md bg-slate-50 text-muted-foreground/60 text-sm">
          <Lock className="h-3 w-3" />
          <span className="italic text-xs">Restricted</span>
        </div>
      </div>
    );
  }

  if (!canEdit) {
    const displayValue = formatDisplayValue(value, type);
    return (
      <div className="space-y-2">
        <Label className="text-muted-foreground text-sm flex items-center gap-1">
          {label}
          <Lock className="h-3 w-3 text-muted-foreground/50" />
        </Label>
        <div className="h-9 px-3 py-2 border rounded-md bg-slate-50 text-sm truncate">
          {displayValue}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={name} className="text-sm">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      {renderDialogInput(type, name, value, onChange, options)}
    </div>
  );
}

function formatDisplayValue(value: any, type: string): string {
  if (value === null || value === undefined || value === '') return '-';

  if (type === 'date') {
    try {
      const date = typeof value === 'string' ? parseISO(value) : value;
      return isValid(date) ? format(date, 'dd MMM yyyy') : '-';
    } catch {
      return '-';
    }
  }
  return String(value);
}

function renderDialogInput(
  type: string,
  name: string,
  value: any,
  onChange: (value: any) => void,
  options: { value: string; label: string }[]
) {
  switch (type) {
    case 'textarea':
      return (
        <Textarea
          id={name}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          className="text-sm"
        />
      );
    case 'select':
      return (
        <Select value={value || ''} onValueChange={onChange}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Select..." />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case 'date':
      return (
        <Input
          type="date"
          id={name}
          value={value ? value.split('T')[0] : ''}
          onChange={(e) => onChange(e.target.value)}
          className="h-9"
        />
      );
    default:
      return (
        <Input
          type={type}
          id={name}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="h-9"
        />
      );
  }
}

export function StudentEditDialog({
  open,
  onOpenChange,
  student,
  permissions,
  onSuccess,
}: StudentEditDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { viewFields, updateFields, isSuperAdmin = false } = permissions;

  const [formData, setFormData] = useState<Record<string, any>>({});
  const [enrollmentData, setEnrollmentData] = useState<Record<string, any>>({});
  const [parentsData, setParentsData] = useState<any[]>([]);
  const [originalFormData, setOriginalFormData] = useState<Record<string, any>>({});
  const [originalEnrollmentData, setOriginalEnrollmentData] = useState<Record<string, any>>({});
  const [originalParentsData, setOriginalParentsData] = useState<any[]>([]);

  useEffect(() => {
    if (open && student) {
      const initialFormData = {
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
      };
      setFormData(initialFormData);
      setOriginalFormData(initialFormData);

      const currentEnrollment = student.current_enrollment || {};
      const initialEnrollment = {
        id: currentEnrollment.id || '',
        roll_number: currentEnrollment.roll_number || '',
        enrollment_number: currentEnrollment.enrollment_number || '',
        status: currentEnrollment.status || 'active',
        remarks: currentEnrollment.remarks || '',
      };
      setEnrollmentData(initialEnrollment);
      setOriginalEnrollmentData(initialEnrollment);

      const initialParents = (student.parents || []).map((sp: any) => ({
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
      setParentsData(initialParents);
      setOriginalParentsData(JSON.parse(JSON.stringify(initialParents)));
    }
  }, [open, student]);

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
    setLoading(true);

    try {
      const changedFields: Record<string, any> = {};
      for (const [key, value] of Object.entries(formData)) {
        const originalValue = originalFormData[key];
        if (value !== originalValue && value !== '') {
          changedFields[key] = value;
        } else if (value === '' && originalValue) {
          changedFields[key] = null;
        }
      }

      const payload: Record<string, any> = { ...changedFields };

      if (enrollmentData.id && permissions.enrollment?.canEditCurrent) {
        const enrollmentChanges: Record<string, any> = { id: enrollmentData.id };

        if (enrollmentData.roll_number !== originalEnrollmentData.roll_number) {
          enrollmentChanges.roll_number = enrollmentData.roll_number
            ? parseInt(enrollmentData.roll_number)
            : null;
        }
        if (enrollmentData.status !== originalEnrollmentData.status) {
          enrollmentChanges.status = enrollmentData.status;
        }
        if (enrollmentData.remarks !== originalEnrollmentData.remarks) {
          enrollmentChanges.remarks = enrollmentData.remarks || null;
        }
        if (
          isSuperAdmin &&
          enrollmentData.enrollment_number !== originalEnrollmentData.enrollment_number
        ) {
          enrollmentChanges.enrollment_number = enrollmentData.enrollment_number;
        }

        if (Object.keys(enrollmentChanges).length > 1) {
          payload.enrollment = enrollmentChanges;
        }
      }

      const parentChanges = parentsData.filter((p, idx) => {
        const original = originalParentsData[idx] || {};
        return (
          p.phone_primary !== original.phone_primary ||
          p.phone_alternate !== original.phone_alternate ||
          p.personal_email !== original.personal_email ||
          p.office_email !== original.office_email ||
          p.is_primary_contact !== original.is_primary_contact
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
        toast({
          title: 'No Changes',
          description: 'No changes were made to save.',
        });
        onOpenChange(false);
        return;
      }

      const response = await fetch(`/api/students/${student.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update student');
      }

      toast({
        title: 'Success',
        description: 'Student updated successfully',
      });

      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const canEditEnrollment = permissions.enrollment?.canEditCurrent ?? false;
  const lightweightParentFields = permissions.parents?.lightweightEditableFields || [];

  const fullName = [student?.first_name, student?.middle_name, student?.last_name]
    .filter(Boolean)
    .join(' ') || 'Student';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Edit Student: {fullName}
            {isSuperAdmin && (
              <Badge variant="outline" className="text-xs">
                Super Admin
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            Update student information. Fields marked with a lock icon are view-only based on your permissions.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Tabs defaultValue="personal" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="personal" className="text-xs">
                <User className="h-3 w-3 mr-1" />
                Personal
              </TabsTrigger>
              <TabsTrigger value="contact" className="text-xs">
                <Phone className="h-3 w-3 mr-1" />
                Contact
              </TabsTrigger>
              <TabsTrigger value="address" className="text-xs">
                <MapPin className="h-3 w-3 mr-1" />
                Address
              </TabsTrigger>
              <TabsTrigger value="enrollment" className="text-xs">
                <GraduationCap className="h-3 w-3 mr-1" />
                Enrollment
              </TabsTrigger>
              <TabsTrigger value="parents" className="text-xs">
                <Users className="h-3 w-3 mr-1" />
                Parents
              </TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-3">
                <EditableDialogField
                  name="first_name"
                  label="First Name"
                  value={formData.first_name}
                  onChange={(v) => handleFieldChange('first_name', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  required
                />
                <EditableDialogField
                  name="middle_name"
                  label="Middle Name"
                  value={formData.middle_name}
                  onChange={(v) => handleFieldChange('middle_name', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                <EditableDialogField
                  name="last_name"
                  label="Last Name"
                  value={formData.last_name}
                  onChange={(v) => handleFieldChange('last_name', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <EditableDialogField
                  name="date_of_birth"
                  label="Date of Birth"
                  value={formData.date_of_birth}
                  onChange={(v) => handleFieldChange('date_of_birth', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="date"
                  required
                />
                <EditableDialogField
                  name="gender"
                  label="Gender"
                  value={formData.gender}
                  onChange={(v) => handleFieldChange('gender', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="select"
                  options={GENDER_OPTIONS}
                  required
                />
                <EditableDialogField
                  name="blood_group"
                  label="Blood Group"
                  value={formData.blood_group}
                  onChange={(v) => handleFieldChange('blood_group', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="select"
                  options={BLOOD_GROUP_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <EditableDialogField
                  name="category"
                  label="Category"
                  value={formData.category}
                  onChange={(v) => handleFieldChange('category', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="select"
                  options={CATEGORY_OPTIONS}
                />
                <EditableDialogField
                  name="religion"
                  label="Religion"
                  value={formData.religion}
                  onChange={(v) => handleFieldChange('religion', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                <EditableDialogField
                  name="nationality"
                  label="Nationality"
                  value={formData.nationality}
                  onChange={(v) => handleFieldChange('nationality', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="aadhar_number"
                  label="Aadhar Number"
                  value={formData.aadhar_number}
                  onChange={(v) => handleFieldChange('aadhar_number', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                {isSuperAdmin && (
                  <div className="space-y-2">
                    <Label htmlFor="admission_number" className="text-sm flex items-center gap-1">
                      Admission Number
                      <Badge variant="outline" className="text-[10px] py-0">
                        Superadmin
                      </Badge>
                    </Label>
                    <Input
                      id="admission_number"
                      value={formData.admission_number}
                      onChange={(e) => handleFieldChange('admission_number', e.target.value)}
                      className="h-9"
                    />
                  </div>
                )}
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-500" />
                  Medical Information
                </h4>
                <div className="space-y-3">
                  <EditableDialogField
                    name="medical_conditions"
                    label="Medical Conditions"
                    value={formData.medical_conditions}
                    onChange={(v) => handleFieldChange('medical_conditions', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                    type="textarea"
                  />
                  <EditableDialogField
                    name="allergies"
                    label="Allergies"
                    value={formData.allergies}
                    onChange={(v) => handleFieldChange('allergies', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                    type="textarea"
                  />
                  <EditableDialogField
                    name="special_needs"
                    label="Special Needs"
                    value={formData.special_needs}
                    onChange={(v) => handleFieldChange('special_needs', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                    type="textarea"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="contact" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="phone"
                  label="Phone"
                  value={formData.phone}
                  onChange={(v) => handleFieldChange('phone', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="tel"
                />
                <EditableDialogField
                  name="email"
                  label="Email"
                  value={formData.email}
                  onChange={(v) => handleFieldChange('email', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="email"
                />
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  Emergency Contact
                </h4>
                <div className="grid grid-cols-3 gap-3">
                  <EditableDialogField
                    name="emergency_contact_name"
                    label="Contact Name"
                    value={formData.emergency_contact_name}
                    onChange={(v) => handleFieldChange('emergency_contact_name', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                  <EditableDialogField
                    name="emergency_contact_phone"
                    label="Contact Phone"
                    value={formData.emergency_contact_phone}
                    onChange={(v) => handleFieldChange('emergency_contact_phone', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                    type="tel"
                  />
                  <EditableDialogField
                    name="emergency_contact_relation"
                    label="Relation"
                    value={formData.emergency_contact_relation}
                    onChange={(v) => handleFieldChange('emergency_contact_relation', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="address" className="space-y-4 mt-4">
              <div className="space-y-3">
                <EditableDialogField
                  name="address_line1"
                  label="Address Line 1"
                  value={formData.address_line1}
                  onChange={(v) => handleFieldChange('address_line1', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                <EditableDialogField
                  name="address_line2"
                  label="Address Line 2"
                  value={formData.address_line2}
                  onChange={(v) => handleFieldChange('address_line2', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="city"
                  label="City"
                  value={formData.city}
                  onChange={(v) => handleFieldChange('city', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                <EditableDialogField
                  name="state"
                  label="State"
                  value={formData.state}
                  onChange={(v) => handleFieldChange('state', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="country"
                  label="Country"
                  value={formData.country}
                  onChange={(v) => handleFieldChange('country', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                <EditableDialogField
                  name="pincode"
                  label="Pincode"
                  value={formData.pincode}
                  onChange={(v) => handleFieldChange('pincode', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-slate-500" />
                  Transfer & Documents
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <EditableDialogField
                    name="previous_school"
                    label="Previous School"
                    value={formData.previous_school}
                    onChange={(v) => handleFieldChange('previous_school', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                  <EditableDialogField
                    name="previous_class"
                    label="Previous Class"
                    value={formData.previous_class}
                    onChange={(v) => handleFieldChange('previous_class', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <EditableDialogField
                    name="transfer_certificate_number"
                    label="Transfer Certificate No."
                    value={formData.transfer_certificate_number}
                    onChange={(v) => handleFieldChange('transfer_certificate_number', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                  <EditableDialogField
                    name="birth_certificate_number"
                    label="Birth Certificate No."
                    value={formData.birth_certificate_number}
                    onChange={(v) => handleFieldChange('birth_certificate_number', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="enrollment" className="space-y-4 mt-4">
              {student?.current_enrollment ? (
                <>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Current Class</p>
                    <p className="font-medium">
                      {student.current_enrollment.academic_sections?.academic_classes?.class_name || '-'} -{' '}
                      {student.current_enrollment.academic_sections?.section_name || '-'}
                    </p>
                  </div>

                  {!canEditEnrollment && (
                    <Alert>
                      <Lock className="h-4 w-4" />
                      <AlertDescription>
                        You do not have permission to edit enrollment details.
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="roll_number" className="text-sm">
                        Roll Number
                      </Label>
                      <Input
                        id="roll_number"
                        type="number"
                        value={enrollmentData.roll_number}
                        onChange={(e) => handleEnrollmentChange('roll_number', e.target.value)}
                        disabled={!canEditEnrollment}
                        className={`h-9 ${!canEditEnrollment ? 'bg-slate-50' : ''}`}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="enrollment_status" className="text-sm">
                        Status
                      </Label>
                      <Select
                        value={enrollmentData.status}
                        onValueChange={(v) => handleEnrollmentChange('status', v)}
                        disabled={!canEditEnrollment}
                      >
                        <SelectTrigger className={`h-9 ${!canEditEnrollment ? 'bg-slate-50' : ''}`}>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {ENROLLMENT_STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {isSuperAdmin && (
                    <div className="space-y-2">
                      <Label htmlFor="enrollment_number" className="text-sm flex items-center gap-1">
                        Enrollment Number
                        <Badge variant="outline" className="text-[10px] py-0">
                          Superadmin
                        </Badge>
                      </Label>
                      <Input
                        id="enrollment_number"
                        value={enrollmentData.enrollment_number}
                        onChange={(e) => handleEnrollmentChange('enrollment_number', e.target.value)}
                        className="h-9"
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <GraduationCap className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No active enrollment found for this student.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="parents" className="space-y-4 mt-4">
              {parentsData.length > 0 ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Quick edit contact information. For full profile edits, visit the Parent Management page.
                  </p>

                  {parentsData.map((parent, idx) => (
                    <div key={parent.id || idx} className="border rounded-lg p-4 space-y-3">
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
                          <Label htmlFor={`primary-${idx}`} className="text-xs">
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

                      <div className="grid grid-cols-2 gap-3">
                        {lightweightParentFields.includes('phone_primary') && (
                          <div className="space-y-2">
                            <Label htmlFor={`phone_primary-${idx}`} className="text-sm">
                              Primary Phone
                            </Label>
                            <Input
                              id={`phone_primary-${idx}`}
                              type="tel"
                              value={parent.phone_primary}
                              onChange={(e) => handleParentChange(idx, 'phone_primary', e.target.value)}
                              className="h-9"
                            />
                          </div>
                        )}
                        {lightweightParentFields.includes('phone_alternate') && (
                          <div className="space-y-2">
                            <Label htmlFor={`phone_alternate-${idx}`} className="text-sm">
                              Alternate Phone
                            </Label>
                            <Input
                              id={`phone_alternate-${idx}`}
                              type="tel"
                              value={parent.phone_alternate}
                              onChange={(e) => handleParentChange(idx, 'phone_alternate', e.target.value)}
                              className="h-9"
                            />
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {lightweightParentFields.includes('personal_email') && (
                          <div className="space-y-2">
                            <Label htmlFor={`personal_email-${idx}`} className="text-sm">
                              Personal Email
                            </Label>
                            <Input
                              id={`personal_email-${idx}`}
                              type="email"
                              value={parent.personal_email}
                              onChange={(e) => handleParentChange(idx, 'personal_email', e.target.value)}
                              className="h-9"
                            />
                          </div>
                        )}
                        {lightweightParentFields.includes('office_email') && (
                          <div className="space-y-2">
                            <Label htmlFor={`office_email-${idx}`} className="text-sm">
                              Office Email
                            </Label>
                            <Input
                              id={`office_email-${idx}`}
                              type="email"
                              value={parent.office_email}
                              onChange={(e) => handleParentChange(idx, 'office_email', e.target.value)}
                              className="h-9"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No parents/guardians linked to this student.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
