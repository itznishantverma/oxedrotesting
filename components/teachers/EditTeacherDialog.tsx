'use client';

import { useState, useEffect } from 'react';
import { Loader2, Lock } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useAllowedFields } from '@/hooks/usePermissions';
import {
  TeacherWithDetails,
  EmploymentType,
  GENDER_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  DESIGNATION_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
} from '@/lib/types/teachers';
import { cn } from '@/lib/utils';

interface EditTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: TeacherWithDetails;
  onSuccess: () => void;
}

interface FormData {
  first_name: string;
  middle_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  blood_group: string;
  nationality: string;
  religion: string;
  marital_status: string;
  employment_type_id: string;
  employment_status: string;
  joining_date: string;
  confirmation_date: string;
  resignation_date: string;
  designation: string;
  department: string;
  personal_email: string;
  office_email: string;
  phone_primary: string;
  phone_alternate: string;
  whatsapp_number: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  address_same_as_permanent: boolean;
  permanent_address_line1: string;
  permanent_address_line2: string;
  permanent_city: string;
  permanent_state: string;
  permanent_country: string;
  permanent_pincode: string;
  aadhar_number: string;
  pan_number: string;
  highest_qualification: string;
  specialization: string;
  additional_qualifications: string;
  certifications: string;
  previous_school_name: string;
  previous_designation: string;
  previous_experience_years: number | undefined;
  total_experience_years: number | undefined;
  joining_from_transfer: boolean;
  bank_name: string;
  bank_account_number: string;
  bank_ifsc_code: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relation: string;
}

function FieldWrapper({
  children,
  isLocked,
  label,
  htmlFor,
  required,
}: {
  children: React.ReactNode;
  isLocked: boolean;
  label: string;
  htmlFor: string;
  required?: boolean;
}) {
  return (
    <div className={cn('relative', isLocked && 'opacity-60')}>
      <div className="flex items-center gap-1.5 mb-1">
        <Label htmlFor={htmlFor}>
          {label}
          {required && ' *'}
        </Label>
        {isLocked && (
          <Lock className="h-3 w-3 text-muted-foreground" />
        )}
      </div>
      {children}
    </div>
  );
}

export function EditTeacherDialog({
  open,
  onOpenChange,
  teacher,
  onSuccess,
}: EditTeacherDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [employmentTypes, setEmploymentTypes] = useState<EmploymentType[]>([]);

  const { fields: allowedFields, loading: fieldsLoading, isFieldAllowed } = useAllowedFields('TEACHERS', 'update');

  const [formData, setFormData] = useState<FormData>({
    first_name: '',
    middle_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    blood_group: '',
    nationality: '',
    religion: '',
    marital_status: '',
    employment_type_id: '',
    employment_status: '',
    joining_date: '',
    confirmation_date: '',
    resignation_date: '',
    designation: '',
    department: '',
    personal_email: '',
    office_email: '',
    phone_primary: '',
    phone_alternate: '',
    whatsapp_number: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    country: '',
    pincode: '',
    address_same_as_permanent: false,
    permanent_address_line1: '',
    permanent_address_line2: '',
    permanent_city: '',
    permanent_state: '',
    permanent_country: '',
    permanent_pincode: '',
    aadhar_number: '',
    pan_number: '',
    highest_qualification: '',
    specialization: '',
    additional_qualifications: '',
    certifications: '',
    previous_school_name: '',
    previous_designation: '',
    previous_experience_years: undefined,
    total_experience_years: undefined,
    joining_from_transfer: false,
    bank_name: '',
    bank_account_number: '',
    bank_ifsc_code: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: '',
  });

  useEffect(() => {
    if (open && teacher) {
      setFormData({
        first_name: teacher.first_name || '',
        middle_name: teacher.middle_name || '',
        last_name: teacher.last_name || '',
        date_of_birth: teacher.date_of_birth || '',
        gender: teacher.gender || '',
        blood_group: teacher.blood_group || '',
        nationality: teacher.nationality || '',
        religion: teacher.religion || '',
        marital_status: teacher.marital_status || '',
        employment_type_id: teacher.employment_type_id || '',
        employment_status: teacher.employment_status || '',
        joining_date: teacher.joining_date || '',
        confirmation_date: teacher.confirmation_date || '',
        resignation_date: teacher.resignation_date || '',
        designation: teacher.designation || '',
        department: teacher.department || '',
        personal_email: teacher.personal_email || '',
        office_email: teacher.office_email || '',
        phone_primary: teacher.phone_primary || '',
        phone_alternate: teacher.phone_alternate || '',
        whatsapp_number: teacher.whatsapp_number || '',
        address_line1: teacher.address_line1 || '',
        address_line2: teacher.address_line2 || '',
        city: teacher.city || '',
        state: teacher.state || '',
        country: teacher.country || '',
        pincode: teacher.pincode || '',
        address_same_as_permanent: teacher.address_same_as_permanent || false,
        permanent_address_line1: teacher.permanent_address_line1 || '',
        permanent_address_line2: teacher.permanent_address_line2 || '',
        permanent_city: teacher.permanent_city || '',
        permanent_state: teacher.permanent_state || '',
        permanent_country: teacher.permanent_country || '',
        permanent_pincode: teacher.permanent_pincode || '',
        aadhar_number: teacher.aadhar_number || '',
        pan_number: teacher.pan_number || '',
        highest_qualification: teacher.highest_qualification || '',
        specialization: teacher.specialization || '',
        additional_qualifications: teacher.additional_qualifications || '',
        certifications: teacher.certifications || '',
        previous_school_name: teacher.previous_school_name || '',
        previous_designation: teacher.previous_designation || '',
        previous_experience_years: teacher.previous_experience_years ?? undefined,
        total_experience_years: teacher.total_experience_years ?? undefined,
        joining_from_transfer: teacher.joining_from_transfer || false,
        bank_name: teacher.bank_name || '',
        bank_account_number: teacher.bank_account_number || '',
        bank_ifsc_code: teacher.bank_ifsc_code || '',
        emergency_contact_name: teacher.emergency_contact_name || '',
        emergency_contact_phone: teacher.emergency_contact_phone || '',
        emergency_contact_relation: teacher.emergency_contact_relation || '',
      });
      fetchEmploymentTypes();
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

  const canEdit = (fieldName: string): boolean => {
    return isFieldAllowed(fieldName);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const updateData: Record<string, any> = {};

      for (const [key, value] of Object.entries(formData)) {
        if (canEdit(key)) {
          const originalValue = (teacher as any)[key];
          if (value !== originalValue && value !== '' || originalValue !== null) {
            updateData[key] = value === '' ? null : value;
          }
        }
      }

      if (Object.keys(updateData).length === 0) {
        toast({
          title: 'No Changes',
          description: 'No changes detected to save.',
        });
        setLoading(false);
        return;
      }

      const response = await fetch(`/api/teachers/${teacher.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to update teacher');
      }

      toast({
        title: 'Success',
        description: 'Teacher updated successfully',
      });
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating teacher:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update teacher',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (fieldsLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Teacher</DialogTitle>
          <DialogDescription>
            Update teacher information. Fields with a lock icon cannot be edited based on your permissions.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="basic">Basic</TabsTrigger>
              <TabsTrigger value="employment">Employment</TabsTrigger>
              <TabsTrigger value="contact">Contact</TabsTrigger>
              <TabsTrigger value="qualifications">Qualifications</TabsTrigger>
              <TabsTrigger value="bank">Bank & Docs</TabsTrigger>
              <TabsTrigger value="status">Status</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-4">
                <FieldWrapper label="First Name" htmlFor="first_name" isLocked={!canEdit('first_name')} required>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    disabled={!canEdit('first_name')}
                    required
                  />
                </FieldWrapper>
                <FieldWrapper label="Middle Name" htmlFor="middle_name" isLocked={!canEdit('middle_name')}>
                  <Input
                    id="middle_name"
                    value={formData.middle_name}
                    onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                    disabled={!canEdit('middle_name')}
                  />
                </FieldWrapper>
                <FieldWrapper label="Last Name" htmlFor="last_name" isLocked={!canEdit('last_name')} required>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    disabled={!canEdit('last_name')}
                    required
                  />
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <FieldWrapper label="Date of Birth" htmlFor="date_of_birth" isLocked={!canEdit('date_of_birth')} required>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    disabled={!canEdit('date_of_birth')}
                    required
                  />
                </FieldWrapper>
                <FieldWrapper label="Gender" htmlFor="gender" isLocked={!canEdit('gender')} required>
                  <Select
                    value={formData.gender}
                    onValueChange={(value) => setFormData({ ...formData, gender: value })}
                    disabled={!canEdit('gender')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {GENDER_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
                <FieldWrapper label="Blood Group" htmlFor="blood_group" isLocked={!canEdit('blood_group')}>
                  <Select
                    value={formData.blood_group}
                    onValueChange={(value) => setFormData({ ...formData, blood_group: value })}
                    disabled={!canEdit('blood_group')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select blood group" />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUP_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <FieldWrapper label="Nationality" htmlFor="nationality" isLocked={!canEdit('nationality')}>
                  <Input
                    id="nationality"
                    value={formData.nationality}
                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                    disabled={!canEdit('nationality')}
                  />
                </FieldWrapper>
                <FieldWrapper label="Religion" htmlFor="religion" isLocked={!canEdit('religion')}>
                  <Input
                    id="religion"
                    value={formData.religion}
                    onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                    disabled={!canEdit('religion')}
                  />
                </FieldWrapper>
                <FieldWrapper label="Marital Status" htmlFor="marital_status" isLocked={!canEdit('marital_status')}>
                  <Select
                    value={formData.marital_status}
                    onValueChange={(value) => setFormData({ ...formData, marital_status: value })}
                    disabled={!canEdit('marital_status')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {MARITAL_STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
              </div>
            </TabsContent>

            <TabsContent value="employment" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <FieldWrapper label="Employment Type" htmlFor="employment_type_id" isLocked={!canEdit('employment_type_id')} required>
                  <Select
                    value={formData.employment_type_id}
                    onValueChange={(value) => setFormData({ ...formData, employment_type_id: value })}
                    disabled={!canEdit('employment_type_id')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {employmentTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
                <FieldWrapper label="Designation" htmlFor="designation" isLocked={!canEdit('designation')} required>
                  <Select
                    value={formData.designation}
                    onValueChange={(value) => setFormData({ ...formData, designation: value })}
                    disabled={!canEdit('designation')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select designation" />
                    </SelectTrigger>
                    <SelectContent>
                      {DESIGNATION_OPTIONS.map((des) => (
                        <SelectItem key={des.value} value={des.value}>
                          {des.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FieldWrapper label="Joining Date" htmlFor="joining_date" isLocked={!canEdit('joining_date')} required>
                  <Input
                    id="joining_date"
                    type="date"
                    value={formData.joining_date}
                    onChange={(e) => setFormData({ ...formData, joining_date: e.target.value })}
                    disabled={!canEdit('joining_date')}
                    required
                  />
                </FieldWrapper>
                <FieldWrapper label="Department" htmlFor="department" isLocked={!canEdit('department')}>
                  <Input
                    id="department"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    disabled={!canEdit('department')}
                    placeholder="e.g., Science, Arts, Commerce"
                  />
                </FieldWrapper>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <h4 className="font-medium">Previous Experience</h4>
                <div className="grid grid-cols-2 gap-4">
                  <FieldWrapper label="Previous School/Institution" htmlFor="previous_school_name" isLocked={!canEdit('previous_school_name')}>
                    <Input
                      id="previous_school_name"
                      value={formData.previous_school_name}
                      onChange={(e) => setFormData({ ...formData, previous_school_name: e.target.value })}
                      disabled={!canEdit('previous_school_name')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Previous Designation" htmlFor="previous_designation" isLocked={!canEdit('previous_designation')}>
                    <Input
                      id="previous_designation"
                      value={formData.previous_designation}
                      onChange={(e) => setFormData({ ...formData, previous_designation: e.target.value })}
                      disabled={!canEdit('previous_designation')}
                    />
                  </FieldWrapper>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FieldWrapper label="Previous Experience (Years)" htmlFor="previous_experience_years" isLocked={!canEdit('previous_experience_years')}>
                    <Input
                      id="previous_experience_years"
                      type="number"
                      min="0"
                      value={formData.previous_experience_years ?? ''}
                      onChange={(e) => setFormData({ ...formData, previous_experience_years: parseInt(e.target.value) || undefined })}
                      disabled={!canEdit('previous_experience_years')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Total Experience (Years)" htmlFor="total_experience_years" isLocked={!canEdit('total_experience_years')}>
                    <Input
                      id="total_experience_years"
                      type="number"
                      min="0"
                      value={formData.total_experience_years ?? ''}
                      onChange={(e) => setFormData({ ...formData, total_experience_years: parseInt(e.target.value) || undefined })}
                      disabled={!canEdit('total_experience_years')}
                    />
                  </FieldWrapper>
                </div>
                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="joining_from_transfer"
                    checked={formData.joining_from_transfer}
                    onCheckedChange={(checked) => setFormData({ ...formData, joining_from_transfer: checked as boolean })}
                    disabled={!canEdit('joining_from_transfer')}
                  />
                  <Label htmlFor="joining_from_transfer" className={cn('cursor-pointer', !canEdit('joining_from_transfer') && 'opacity-60')}>
                    Joining from transfer
                    {!canEdit('joining_from_transfer') && <Lock className="inline h-3 w-3 ml-1" />}
                  </Label>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="contact" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <FieldWrapper label="Primary Phone" htmlFor="phone_primary" isLocked={!canEdit('phone_primary')} required>
                  <Input
                    id="phone_primary"
                    value={formData.phone_primary}
                    onChange={(e) => setFormData({ ...formData, phone_primary: e.target.value })}
                    disabled={!canEdit('phone_primary')}
                    placeholder="10-digit number"
                    required
                  />
                </FieldWrapper>
                <FieldWrapper label="Alternate Phone" htmlFor="phone_alternate" isLocked={!canEdit('phone_alternate')}>
                  <Input
                    id="phone_alternate"
                    value={formData.phone_alternate}
                    onChange={(e) => setFormData({ ...formData, phone_alternate: e.target.value })}
                    disabled={!canEdit('phone_alternate')}
                  />
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <FieldWrapper label="Personal Email" htmlFor="personal_email" isLocked={!canEdit('personal_email')}>
                  <Input
                    id="personal_email"
                    type="email"
                    value={formData.personal_email}
                    onChange={(e) => setFormData({ ...formData, personal_email: e.target.value })}
                    disabled={!canEdit('personal_email')}
                  />
                </FieldWrapper>
                <FieldWrapper label="Office Email" htmlFor="office_email" isLocked={!canEdit('office_email')}>
                  <Input
                    id="office_email"
                    type="email"
                    value={formData.office_email}
                    onChange={(e) => setFormData({ ...formData, office_email: e.target.value })}
                    disabled={!canEdit('office_email')}
                  />
                </FieldWrapper>
                <FieldWrapper label="WhatsApp Number" htmlFor="whatsapp_number" isLocked={!canEdit('whatsapp_number')}>
                  <Input
                    id="whatsapp_number"
                    value={formData.whatsapp_number}
                    onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                    disabled={!canEdit('whatsapp_number')}
                  />
                </FieldWrapper>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <h4 className="font-medium">Current Address</h4>
                <FieldWrapper label="Address Line 1" htmlFor="address_line1" isLocked={!canEdit('address_line1')}>
                  <Input
                    id="address_line1"
                    value={formData.address_line1}
                    onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                    disabled={!canEdit('address_line1')}
                  />
                </FieldWrapper>
                <FieldWrapper label="Address Line 2" htmlFor="address_line2" isLocked={!canEdit('address_line2')}>
                  <Input
                    id="address_line2"
                    value={formData.address_line2}
                    onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
                    disabled={!canEdit('address_line2')}
                  />
                </FieldWrapper>
                <div className="grid grid-cols-4 gap-4">
                  <FieldWrapper label="City" htmlFor="city" isLocked={!canEdit('city')}>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      disabled={!canEdit('city')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="State" htmlFor="state" isLocked={!canEdit('state')}>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      disabled={!canEdit('state')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Country" htmlFor="country" isLocked={!canEdit('country')}>
                    <Input
                      id="country"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      disabled={!canEdit('country')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Pincode" htmlFor="pincode" isLocked={!canEdit('pincode')}>
                    <Input
                      id="pincode"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                      disabled={!canEdit('pincode')}
                    />
                  </FieldWrapper>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="address_same_as_permanent"
                  checked={formData.address_same_as_permanent}
                  onCheckedChange={(checked) => setFormData({ ...formData, address_same_as_permanent: checked as boolean })}
                  disabled={!canEdit('address_same_as_permanent')}
                />
                <Label htmlFor="address_same_as_permanent" className={cn('cursor-pointer', !canEdit('address_same_as_permanent') && 'opacity-60')}>
                  Permanent address same as current address
                  {!canEdit('address_same_as_permanent') && <Lock className="inline h-3 w-3 ml-1" />}
                </Label>
              </div>

              {!formData.address_same_as_permanent && (
                <div className="space-y-2 pt-4 border-t">
                  <h4 className="font-medium">Permanent Address</h4>
                  <FieldWrapper label="Address Line 1" htmlFor="permanent_address_line1" isLocked={!canEdit('permanent_address_line1')}>
                    <Input
                      id="permanent_address_line1"
                      value={formData.permanent_address_line1}
                      onChange={(e) => setFormData({ ...formData, permanent_address_line1: e.target.value })}
                      disabled={!canEdit('permanent_address_line1')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Address Line 2" htmlFor="permanent_address_line2" isLocked={!canEdit('permanent_address_line2')}>
                    <Input
                      id="permanent_address_line2"
                      value={formData.permanent_address_line2}
                      onChange={(e) => setFormData({ ...formData, permanent_address_line2: e.target.value })}
                      disabled={!canEdit('permanent_address_line2')}
                    />
                  </FieldWrapper>
                  <div className="grid grid-cols-4 gap-4">
                    <FieldWrapper label="City" htmlFor="permanent_city" isLocked={!canEdit('permanent_city')}>
                      <Input
                        id="permanent_city"
                        value={formData.permanent_city}
                        onChange={(e) => setFormData({ ...formData, permanent_city: e.target.value })}
                        disabled={!canEdit('permanent_city')}
                      />
                    </FieldWrapper>
                    <FieldWrapper label="State" htmlFor="permanent_state" isLocked={!canEdit('permanent_state')}>
                      <Input
                        id="permanent_state"
                        value={formData.permanent_state}
                        onChange={(e) => setFormData({ ...formData, permanent_state: e.target.value })}
                        disabled={!canEdit('permanent_state')}
                      />
                    </FieldWrapper>
                    <FieldWrapper label="Country" htmlFor="permanent_country" isLocked={!canEdit('permanent_country')}>
                      <Input
                        id="permanent_country"
                        value={formData.permanent_country}
                        onChange={(e) => setFormData({ ...formData, permanent_country: e.target.value })}
                        disabled={!canEdit('permanent_country')}
                      />
                    </FieldWrapper>
                    <FieldWrapper label="Pincode" htmlFor="permanent_pincode" isLocked={!canEdit('permanent_pincode')}>
                      <Input
                        id="permanent_pincode"
                        value={formData.permanent_pincode}
                        onChange={(e) => setFormData({ ...formData, permanent_pincode: e.target.value })}
                        disabled={!canEdit('permanent_pincode')}
                      />
                    </FieldWrapper>
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-4 border-t">
                <h4 className="font-medium">Emergency Contact</h4>
                <div className="grid grid-cols-3 gap-4">
                  <FieldWrapper label="Name" htmlFor="emergency_contact_name" isLocked={!canEdit('emergency_contact_name')}>
                    <Input
                      id="emergency_contact_name"
                      value={formData.emergency_contact_name}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                      disabled={!canEdit('emergency_contact_name')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Phone" htmlFor="emergency_contact_phone" isLocked={!canEdit('emergency_contact_phone')}>
                    <Input
                      id="emergency_contact_phone"
                      value={formData.emergency_contact_phone}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                      disabled={!canEdit('emergency_contact_phone')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Relation" htmlFor="emergency_contact_relation" isLocked={!canEdit('emergency_contact_relation')}>
                    <Input
                      id="emergency_contact_relation"
                      value={formData.emergency_contact_relation}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_relation: e.target.value })}
                      disabled={!canEdit('emergency_contact_relation')}
                    />
                  </FieldWrapper>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="qualifications" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <FieldWrapper label="Highest Qualification" htmlFor="highest_qualification" isLocked={!canEdit('highest_qualification')}>
                  <Input
                    id="highest_qualification"
                    value={formData.highest_qualification}
                    onChange={(e) => setFormData({ ...formData, highest_qualification: e.target.value })}
                    disabled={!canEdit('highest_qualification')}
                    placeholder="e.g., M.Ed., B.Ed., Ph.D."
                  />
                </FieldWrapper>
                <FieldWrapper label="Specialization" htmlFor="specialization" isLocked={!canEdit('specialization')}>
                  <Input
                    id="specialization"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    disabled={!canEdit('specialization')}
                    placeholder="e.g., Mathematics, Physics"
                  />
                </FieldWrapper>
              </div>

              <FieldWrapper label="Additional Qualifications" htmlFor="additional_qualifications" isLocked={!canEdit('additional_qualifications')}>
                <Textarea
                  id="additional_qualifications"
                  value={formData.additional_qualifications}
                  onChange={(e) => setFormData({ ...formData, additional_qualifications: e.target.value })}
                  disabled={!canEdit('additional_qualifications')}
                  placeholder="List any additional degrees, diplomas, or courses"
                  rows={3}
                />
              </FieldWrapper>

              <FieldWrapper label="Certifications" htmlFor="certifications" isLocked={!canEdit('certifications')}>
                <Textarea
                  id="certifications"
                  value={formData.certifications}
                  onChange={(e) => setFormData({ ...formData, certifications: e.target.value })}
                  disabled={!canEdit('certifications')}
                  placeholder="List any professional certifications"
                  rows={3}
                />
              </FieldWrapper>
            </TabsContent>

            <TabsContent value="bank" className="space-y-4 mt-4">
              <div className="space-y-4">
                <h4 className="font-medium">Identity Documents</h4>
                <div className="grid grid-cols-2 gap-4">
                  <FieldWrapper label="Aadhar Number" htmlFor="aadhar_number" isLocked={!canEdit('aadhar_number')}>
                    <Input
                      id="aadhar_number"
                      value={formData.aadhar_number}
                      onChange={(e) => setFormData({ ...formData, aadhar_number: e.target.value })}
                      disabled={!canEdit('aadhar_number')}
                      maxLength={12}
                      placeholder="12-digit number"
                    />
                  </FieldWrapper>
                  <FieldWrapper label="PAN Number" htmlFor="pan_number" isLocked={!canEdit('pan_number')}>
                    <Input
                      id="pan_number"
                      value={formData.pan_number}
                      onChange={(e) => setFormData({ ...formData, pan_number: e.target.value.toUpperCase() })}
                      disabled={!canEdit('pan_number')}
                      maxLength={10}
                      placeholder="e.g., ABCDE1234F"
                    />
                  </FieldWrapper>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium">Bank Details (for salary)</h4>
                <div className="grid grid-cols-3 gap-4">
                  <FieldWrapper label="Bank Name" htmlFor="bank_name" isLocked={!canEdit('bank_name')}>
                    <Input
                      id="bank_name"
                      value={formData.bank_name}
                      onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                      disabled={!canEdit('bank_name')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Account Number" htmlFor="bank_account_number" isLocked={!canEdit('bank_account_number')}>
                    <Input
                      id="bank_account_number"
                      value={formData.bank_account_number}
                      onChange={(e) => setFormData({ ...formData, bank_account_number: e.target.value })}
                      disabled={!canEdit('bank_account_number')}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="IFSC Code" htmlFor="bank_ifsc_code" isLocked={!canEdit('bank_ifsc_code')}>
                    <Input
                      id="bank_ifsc_code"
                      value={formData.bank_ifsc_code}
                      onChange={(e) => setFormData({ ...formData, bank_ifsc_code: e.target.value.toUpperCase() })}
                      disabled={!canEdit('bank_ifsc_code')}
                      maxLength={11}
                    />
                  </FieldWrapper>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="status" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <FieldWrapper label="Employment Status" htmlFor="employment_status" isLocked={!canEdit('employment_status')}>
                  <Select
                    value={formData.employment_status}
                    onValueChange={(value) => setFormData({ ...formData, employment_status: value })}
                    disabled={!canEdit('employment_status')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {EMPLOYMENT_STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FieldWrapper label="Confirmation Date" htmlFor="confirmation_date" isLocked={!canEdit('confirmation_date')}>
                  <Input
                    id="confirmation_date"
                    type="date"
                    value={formData.confirmation_date}
                    onChange={(e) => setFormData({ ...formData, confirmation_date: e.target.value })}
                    disabled={!canEdit('confirmation_date')}
                  />
                </FieldWrapper>
                <FieldWrapper label="Resignation Date" htmlFor="resignation_date" isLocked={!canEdit('resignation_date')}>
                  <Input
                    id="resignation_date"
                    type="date"
                    value={formData.resignation_date}
                    onChange={(e) => setFormData({ ...formData, resignation_date: e.target.value })}
                    disabled={!canEdit('resignation_date')}
                  />
                </FieldWrapper>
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
