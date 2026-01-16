'use client';

import { useState, useEffect } from 'react';
import { Loader2, Lock, AlertCircle, User, Phone, MapPin, Briefcase, GraduationCap, CreditCard } from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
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
  TeacherWithDetails,
  EmploymentType,
  getTeacherFullName,
  GENDER_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  DESIGNATION_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/lib/types/teachers';
import { format, parseISO, isValid } from 'date-fns';

interface TeacherEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: TeacherWithDetails;
  permissions: {
    canUpdate: boolean;
    viewFields: string[];
    updateFields: string[];
    isSuperAdmin?: boolean;
  };
  onSuccess: () => void;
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
  maxLength,
}: {
  name: string;
  label: string;
  value: any;
  onChange: (value: any) => void;
  viewFields: string[];
  updateFields: string[];
  type?: 'text' | 'email' | 'tel' | 'date' | 'textarea' | 'select' | 'number';
  options?: { value: string; label: string }[];
  required?: boolean;
  maxLength?: number;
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
      {renderDialogInput(type, name, value, onChange, options, maxLength)}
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
  options: { value: string; label: string }[],
  maxLength?: number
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
    case 'number':
      return (
        <Input
          type="number"
          id={name}
          value={value || ''}
          onChange={(e) => onChange(e.target.value ? parseInt(e.target.value) : undefined)}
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
          maxLength={maxLength}
        />
      );
  }
}

export function TeacherEditDialog({
  open,
  onOpenChange,
  teacher,
  permissions,
  onSuccess,
}: TeacherEditDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employmentTypes, setEmploymentTypes] = useState<EmploymentType[]>([]);

  const { viewFields, updateFields, isSuperAdmin = false } = permissions;

  const [formData, setFormData] = useState<Partial<TeacherWithDetails>>({});
  const [originalFormData, setOriginalFormData] = useState<Partial<TeacherWithDetails>>({});

  useEffect(() => {
    if (open) {
      fetchEmploymentTypes();
    }
  }, [open]);

  useEffect(() => {
    if (open && teacher) {
      const initialData = { ...teacher };
      setFormData(initialData);
      setOriginalFormData(initialData);
    }
  }, [open, teacher]);

  const fetchEmploymentTypes = async () => {
    try {
      const response = await fetch('/api/employment-types');
      if (response.ok) {
        const result = await response.json();
        setEmploymentTypes(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching employment types:', error);
    }
  };

  const handleFieldChange = (name: string, value: any) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const changedFields: Record<string, any> = {};
      for (const [key, value] of Object.entries(formData)) {
        if (key === 'employment_types' || key === 'users') continue;
        const originalValue = (originalFormData as any)[key];
        if (value !== originalValue) {
          changedFields[key] = value === '' ? null : value;
        }
      }

      if (Object.keys(changedFields).length === 0) {
        toast({
          title: 'No Changes',
          description: 'No changes were made to save.',
        });
        onOpenChange(false);
        return;
      }

      const response = await fetch(`/api/teachers/${teacher.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changedFields),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update teacher');
      }

      toast({
        title: 'Success',
        description: 'Teacher updated successfully',
      });

      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const fullName = getTeacherFullName(teacher);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Edit Teacher: {fullName}
            {isSuperAdmin && (
              <Badge variant="outline" className="text-xs">
                Super Admin
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            Update teacher information. Fields marked with a lock icon are view-only based on your permissions.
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
              <TabsTrigger value="employment" className="text-xs">
                <Briefcase className="h-3 w-3 mr-1" />
                Employment
              </TabsTrigger>
              <TabsTrigger value="contact" className="text-xs">
                <Phone className="h-3 w-3 mr-1" />
                Contact
              </TabsTrigger>
              <TabsTrigger value="qualifications" className="text-xs">
                <GraduationCap className="h-3 w-3 mr-1" />
                Qualifications
              </TabsTrigger>
              <TabsTrigger value="documents" className="text-xs">
                <CreditCard className="h-3 w-3 mr-1" />
                Documents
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
                  name="nationality"
                  label="Nationality"
                  value={formData.nationality}
                  onChange={(v) => handleFieldChange('nationality', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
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
                  name="marital_status"
                  label="Marital Status"
                  value={formData.marital_status}
                  onChange={(v) => handleFieldChange('marital_status', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="select"
                  options={MARITAL_STATUS_OPTIONS}
                />
              </div>
            </TabsContent>

            <TabsContent value="employment" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="employment_type_id"
                  label="Employment Type"
                  value={formData.employment_type_id}
                  onChange={(v) => handleFieldChange('employment_type_id', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="select"
                  options={employmentTypes.map(t => ({ value: t.id, label: t.name }))}
                  required
                />
                <EditableDialogField
                  name="designation"
                  label="Designation"
                  value={formData.designation}
                  onChange={(v) => handleFieldChange('designation', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="select"
                  options={DESIGNATION_OPTIONS}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="department"
                  label="Department"
                  value={formData.department}
                  onChange={(v) => handleFieldChange('department', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                <EditableDialogField
                  name="employment_status"
                  label="Status"
                  value={formData.employment_status}
                  onChange={(v) => handleFieldChange('employment_status', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="select"
                  options={EMPLOYMENT_STATUS_OPTIONS}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <EditableDialogField
                  name="joining_date"
                  label="Joining Date"
                  value={formData.joining_date}
                  onChange={(v) => handleFieldChange('joining_date', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="date"
                  required
                />
                <EditableDialogField
                  name="confirmation_date"
                  label="Confirmation Date"
                  value={formData.confirmation_date}
                  onChange={(v) => handleFieldChange('confirmation_date', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="date"
                />
                <EditableDialogField
                  name="total_experience_years"
                  label="Total Experience (Years)"
                  value={formData.total_experience_years}
                  onChange={(v) => handleFieldChange('total_experience_years', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="number"
                />
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3">Previous Experience</h4>
                <div className="grid grid-cols-2 gap-3">
                  <EditableDialogField
                    name="previous_school_name"
                    label="Previous School"
                    value={formData.previous_school_name}
                    onChange={(v) => handleFieldChange('previous_school_name', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                  <EditableDialogField
                    name="previous_designation"
                    label="Previous Designation"
                    value={formData.previous_designation}
                    onChange={(v) => handleFieldChange('previous_designation', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <EditableDialogField
                    name="previous_experience_years"
                    label="Previous Experience (Years)"
                    value={formData.previous_experience_years}
                    onChange={(v) => handleFieldChange('previous_experience_years', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                    type="number"
                  />
                  <div className="flex items-center gap-2 pt-6">
                    <Checkbox
                      id="joining_from_transfer"
                      checked={formData.joining_from_transfer || false}
                      onCheckedChange={(checked) => handleFieldChange('joining_from_transfer', checked)}
                    />
                    <Label htmlFor="joining_from_transfer" className="text-sm cursor-pointer">
                      Joining from transfer
                    </Label>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="contact" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="phone_primary"
                  label="Primary Phone"
                  value={formData.phone_primary}
                  onChange={(v) => handleFieldChange('phone_primary', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="tel"
                  required
                />
                <EditableDialogField
                  name="phone_alternate"
                  label="Alternate Phone"
                  value={formData.phone_alternate}
                  onChange={(v) => handleFieldChange('phone_alternate', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="tel"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <EditableDialogField
                  name="personal_email"
                  label="Personal Email"
                  value={formData.personal_email}
                  onChange={(v) => handleFieldChange('personal_email', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="email"
                />
                <EditableDialogField
                  name="office_email"
                  label="Office Email"
                  value={formData.office_email}
                  onChange={(v) => handleFieldChange('office_email', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="email"
                />
                <EditableDialogField
                  name="whatsapp_number"
                  label="WhatsApp Number"
                  value={formData.whatsapp_number}
                  onChange={(v) => handleFieldChange('whatsapp_number', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  type="tel"
                />
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Current Address
                </h4>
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
                  <div className="grid grid-cols-4 gap-3">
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
                </div>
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

            <TabsContent value="qualifications" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="highest_qualification"
                  label="Highest Qualification"
                  value={formData.highest_qualification}
                  onChange={(v) => handleFieldChange('highest_qualification', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
                <EditableDialogField
                  name="specialization"
                  label="Specialization"
                  value={formData.specialization}
                  onChange={(v) => handleFieldChange('specialization', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                />
              </div>

              <EditableDialogField
                name="additional_qualifications"
                label="Additional Qualifications"
                value={formData.additional_qualifications}
                onChange={(v) => handleFieldChange('additional_qualifications', v)}
                viewFields={viewFields}
                updateFields={updateFields}
                type="textarea"
              />

              <EditableDialogField
                name="certifications"
                label="Certifications"
                value={formData.certifications}
                onChange={(v) => handleFieldChange('certifications', v)}
                viewFields={viewFields}
                updateFields={updateFields}
                type="textarea"
              />
            </TabsContent>

            <TabsContent value="documents" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <EditableDialogField
                  name="aadhar_number"
                  label="Aadhar Number"
                  value={formData.aadhar_number}
                  onChange={(v) => handleFieldChange('aadhar_number', v)}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  maxLength={12}
                />
                <EditableDialogField
                  name="pan_number"
                  label="PAN Number"
                  value={formData.pan_number}
                  onChange={(v) => handleFieldChange('pan_number', v?.toUpperCase())}
                  viewFields={viewFields}
                  updateFields={updateFields}
                  maxLength={10}
                />
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3">Bank Details</h4>
                <div className="grid grid-cols-3 gap-3">
                  <EditableDialogField
                    name="bank_name"
                    label="Bank Name"
                    value={formData.bank_name}
                    onChange={(v) => handleFieldChange('bank_name', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                  <EditableDialogField
                    name="bank_account_number"
                    label="Account Number"
                    value={formData.bank_account_number}
                    onChange={(v) => handleFieldChange('bank_account_number', v)}
                    viewFields={viewFields}
                    updateFields={updateFields}
                  />
                  <EditableDialogField
                    name="bank_ifsc_code"
                    label="IFSC Code"
                    value={formData.bank_ifsc_code}
                    onChange={(v) => handleFieldChange('bank_ifsc_code', v?.toUpperCase())}
                    viewFields={viewFields}
                    updateFields={updateFields}
                    maxLength={11}
                  />
                </div>
              </div>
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
