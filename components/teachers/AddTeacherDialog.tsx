'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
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
import {
  TeacherCreationData,
  TeacherCredentials,
  GENDER_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  DESIGNATION_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/lib/types/teachers';
import { TeacherCredentialsDialog } from './TeacherCredentialsDialog';
import { useEmploymentTypes } from '@/hooks/api';

interface AddTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const initialFormData: TeacherCreationData = {
  first_name: '',
  middle_name: '',
  last_name: '',
  date_of_birth: '',
  gender: 'male',
  blood_group: undefined,
  nationality: 'Indian',
  religion: '',
  marital_status: '',
  photo_url: '',
  employment_type_id: '',
  joining_date: new Date().toISOString().split('T')[0],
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
  country: 'India',
  pincode: '',
  address_same_as_permanent: false,
  permanent_address_line1: '',
  permanent_address_line2: '',
  permanent_city: '',
  permanent_state: '',
  permanent_country: 'India',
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
  create_account: false,
};

export function AddTeacherDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddTeacherDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [credentials, setCredentials] = useState<TeacherCredentials[] | null>(null);
  const [formData, setFormData] = useState<TeacherCreationData>(initialFormData);
  const { employmentTypes } = useEmploymentTypes();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error('You must be logged in to create teachers');
      }

      if (!formData.first_name || !formData.last_name) {
        throw new Error('First name and last name are required');
      }

      if (!formData.date_of_birth) {
        throw new Error('Date of birth is required');
      }

      if (!formData.employment_type_id) {
        throw new Error('Employment type is required');
      }

      if (!formData.joining_date) {
        throw new Error('Joining date is required');
      }

      if (!formData.designation) {
        throw new Error('Designation is required');
      }

      if (!formData.phone_primary) {
        throw new Error('Primary phone number is required');
      }

      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(formData.phone_primary.replace(/\D/g, ''))) {
        throw new Error('Primary phone must be 10 digits');
      }

      if (formData.aadhar_number) {
        const aadharDigits = formData.aadhar_number.replace(/\D/g, '');
        if (aadharDigits.length !== 12) {
          throw new Error('Aadhar number must be exactly 12 digits');
        }
      }

      if (formData.pan_number) {
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
        if (!panRegex.test(formData.pan_number.toUpperCase())) {
          throw new Error('Invalid PAN number format');
        }
      }

      const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-teacher`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to create teacher');
      }

      if (result.credentials && result.credentials.length > 0) {
        setCredentials(result.credentials);
      } else {
        toast({
          title: 'Success',
          description: 'Teacher created successfully',
        });
        onSuccess();
        handleClose();
      }
    } catch (error: any) {
      console.error('Error creating teacher:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create teacher',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData(initialFormData);
    setCredentials(null);
    onOpenChange(false);
  };

  if (credentials) {
    return (
      <TeacherCredentialsDialog
        open={open}
        onClose={() => {
          onSuccess();
          handleClose();
        }}
        credentials={credentials}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Teacher</DialogTitle>
          <DialogDescription>
            Create a new teacher record. All fields marked with * are required.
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
              <TabsTrigger value="account">Account</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="middle_name">Middle Name</Label>
                  <Input
                    id="middle_name"
                    value={formData.middle_name}
                    onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="last_name">Last Name *</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="date_of_birth">Date of Birth *</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="gender">Gender *</Label>
                  <Select
                    value={formData.gender}
                    onValueChange={(value: any) => setFormData({ ...formData, gender: value })}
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
                </div>
                <div>
                  <Label htmlFor="blood_group">Blood Group</Label>
                  <Select
                    value={formData.blood_group}
                    onValueChange={(value: any) => setFormData({ ...formData, blood_group: value })}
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
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="nationality">Nationality</Label>
                  <Input
                    id="nationality"
                    value={formData.nationality}
                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="religion">Religion</Label>
                  <Input
                    id="religion"
                    value={formData.religion}
                    onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="marital_status">Marital Status</Label>
                  <Select
                    value={formData.marital_status}
                    onValueChange={(value) => setFormData({ ...formData, marital_status: value })}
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
                </div>
              </div>
            </TabsContent>

            <TabsContent value="employment" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="employment_type_id">Employment Type *</Label>
                  <Select
                    value={formData.employment_type_id}
                    onValueChange={(value) => setFormData({ ...formData, employment_type_id: value })}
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
                </div>
                <div>
                  <Label htmlFor="designation">Designation *</Label>
                  <Select
                    value={formData.designation}
                    onValueChange={(value) => setFormData({ ...formData, designation: value })}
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
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="joining_date">Joining Date *</Label>
                  <Input
                    id="joining_date"
                    type="date"
                    value={formData.joining_date}
                    onChange={(e) => setFormData({ ...formData, joining_date: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="e.g., Science, Arts, Commerce"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <h4 className="font-medium">Previous Experience (Optional)</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="previous_school_name">Previous School/Institution</Label>
                    <Input
                      id="previous_school_name"
                      value={formData.previous_school_name}
                      onChange={(e) => setFormData({ ...formData, previous_school_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="previous_designation">Previous Designation</Label>
                    <Input
                      id="previous_designation"
                      value={formData.previous_designation}
                      onChange={(e) => setFormData({ ...formData, previous_designation: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="previous_experience_years">Previous Experience (Years)</Label>
                    <Input
                      id="previous_experience_years"
                      type="number"
                      min="0"
                      value={formData.previous_experience_years || ''}
                      onChange={(e) => setFormData({ ...formData, previous_experience_years: parseInt(e.target.value) || undefined })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="total_experience_years">Total Experience (Years)</Label>
                    <Input
                      id="total_experience_years"
                      type="number"
                      min="0"
                      value={formData.total_experience_years || ''}
                      onChange={(e) => setFormData({ ...formData, total_experience_years: parseInt(e.target.value) || undefined })}
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="joining_from_transfer"
                    checked={formData.joining_from_transfer}
                    onCheckedChange={(checked) => setFormData({ ...formData, joining_from_transfer: checked as boolean })}
                  />
                  <Label htmlFor="joining_from_transfer" className="cursor-pointer">
                    Joining from transfer
                  </Label>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="contact" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone_primary">Primary Phone *</Label>
                  <Input
                    id="phone_primary"
                    value={formData.phone_primary}
                    onChange={(e) => setFormData({ ...formData, phone_primary: e.target.value })}
                    placeholder="10-digit number"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone_alternate">Alternate Phone</Label>
                  <Input
                    id="phone_alternate"
                    value={formData.phone_alternate}
                    onChange={(e) => setFormData({ ...formData, phone_alternate: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="personal_email">Personal Email</Label>
                  <Input
                    id="personal_email"
                    type="email"
                    value={formData.personal_email}
                    onChange={(e) => setFormData({ ...formData, personal_email: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="office_email">Office Email</Label>
                  <Input
                    id="office_email"
                    type="email"
                    value={formData.office_email}
                    onChange={(e) => setFormData({ ...formData, office_email: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="whatsapp_number">WhatsApp Number</Label>
                  <Input
                    id="whatsapp_number"
                    value={formData.whatsapp_number}
                    onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <h4 className="font-medium">Current Address</h4>
                <div>
                  <Label htmlFor="address_line1">Address Line 1</Label>
                  <Input
                    id="address_line1"
                    value={formData.address_line1}
                    onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="address_line2">Address Line 2</Label>
                  <Input
                    id="address_line2"
                    value={formData.address_line2}
                    onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input
                      id="pincode"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="address_same_as_permanent"
                  checked={formData.address_same_as_permanent}
                  onCheckedChange={(checked) => setFormData({ ...formData, address_same_as_permanent: checked as boolean })}
                />
                <Label htmlFor="address_same_as_permanent" className="cursor-pointer">
                  Permanent address same as current address
                </Label>
              </div>

              {!formData.address_same_as_permanent && (
                <div className="space-y-2 pt-4 border-t">
                  <h4 className="font-medium">Permanent Address</h4>
                  <div>
                    <Label htmlFor="permanent_address_line1">Address Line 1</Label>
                    <Input
                      id="permanent_address_line1"
                      value={formData.permanent_address_line1}
                      onChange={(e) => setFormData({ ...formData, permanent_address_line1: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="permanent_address_line2">Address Line 2</Label>
                    <Input
                      id="permanent_address_line2"
                      value={formData.permanent_address_line2}
                      onChange={(e) => setFormData({ ...formData, permanent_address_line2: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="permanent_city">City</Label>
                      <Input
                        id="permanent_city"
                        value={formData.permanent_city}
                        onChange={(e) => setFormData({ ...formData, permanent_city: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="permanent_state">State</Label>
                      <Input
                        id="permanent_state"
                        value={formData.permanent_state}
                        onChange={(e) => setFormData({ ...formData, permanent_state: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="permanent_country">Country</Label>
                      <Input
                        id="permanent_country"
                        value={formData.permanent_country}
                        onChange={(e) => setFormData({ ...formData, permanent_country: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="permanent_pincode">Pincode</Label>
                      <Input
                        id="permanent_pincode"
                        value={formData.permanent_pincode}
                        onChange={(e) => setFormData({ ...formData, permanent_pincode: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-4 border-t">
                <h4 className="font-medium">Emergency Contact</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="emergency_contact_name">Name</Label>
                    <Input
                      id="emergency_contact_name"
                      value={formData.emergency_contact_name}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="emergency_contact_phone">Phone</Label>
                    <Input
                      id="emergency_contact_phone"
                      value={formData.emergency_contact_phone}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="emergency_contact_relation">Relation</Label>
                    <Input
                      id="emergency_contact_relation"
                      value={formData.emergency_contact_relation}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_relation: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="qualifications" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="highest_qualification">Highest Qualification</Label>
                  <Input
                    id="highest_qualification"
                    value={formData.highest_qualification}
                    onChange={(e) => setFormData({ ...formData, highest_qualification: e.target.value })}
                    placeholder="e.g., M.Ed., B.Ed., Ph.D."
                  />
                </div>
                <div>
                  <Label htmlFor="specialization">Specialization</Label>
                  <Input
                    id="specialization"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    placeholder="e.g., Mathematics, Physics"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="additional_qualifications">Additional Qualifications</Label>
                <Textarea
                  id="additional_qualifications"
                  value={formData.additional_qualifications}
                  onChange={(e) => setFormData({ ...formData, additional_qualifications: e.target.value })}
                  placeholder="List any additional degrees, diplomas, or courses"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="certifications">Certifications</Label>
                <Textarea
                  id="certifications"
                  value={formData.certifications}
                  onChange={(e) => setFormData({ ...formData, certifications: e.target.value })}
                  placeholder="List any professional certifications"
                  rows={3}
                />
              </div>
            </TabsContent>

            <TabsContent value="bank" className="space-y-4 mt-4">
              <div className="space-y-4">
                <h4 className="font-medium">Identity Documents</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="aadhar_number">Aadhar Number</Label>
                    <Input
                      id="aadhar_number"
                      value={formData.aadhar_number}
                      onChange={(e) => setFormData({ ...formData, aadhar_number: e.target.value })}
                      maxLength={12}
                      placeholder="12-digit number"
                    />
                  </div>
                  <div>
                    <Label htmlFor="pan_number">PAN Number</Label>
                    <Input
                      id="pan_number"
                      value={formData.pan_number}
                      onChange={(e) => setFormData({ ...formData, pan_number: e.target.value.toUpperCase() })}
                      maxLength={10}
                      placeholder="e.g., ABCDE1234F"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium">Bank Details (for salary)</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="bank_name">Bank Name</Label>
                    <Input
                      id="bank_name"
                      value={formData.bank_name}
                      onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bank_account_number">Account Number</Label>
                    <Input
                      id="bank_account_number"
                      value={formData.bank_account_number}
                      onChange={(e) => setFormData({ ...formData, bank_account_number: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bank_ifsc_code">IFSC Code</Label>
                    <Input
                      id="bank_ifsc_code"
                      value={formData.bank_ifsc_code}
                      onChange={(e) => setFormData({ ...formData, bank_ifsc_code: e.target.value.toUpperCase() })}
                      maxLength={11}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="account" className="space-y-4 mt-4">
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="create_account"
                    checked={formData.create_account}
                    onCheckedChange={(checked) => setFormData({ ...formData, create_account: checked as boolean })}
                  />
                  <div className="space-y-1">
                    <Label htmlFor="create_account" className="cursor-pointer font-medium">
                      Create login account for this teacher
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      If enabled, login credentials will be generated for the teacher. You can also create an account later from the teacher profile.
                    </p>
                  </div>
                </div>
              </div>

              {formData.create_account && (
                <div className="space-y-4 p-4 border rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Leave the fields below empty to auto-generate credentials. The generated credentials will be shown after creation for you to share with the teacher.
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="email">Login Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Auto-generated if empty"
                      />
                    </div>
                    <div>
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Auto-generated if empty"
                      />
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Teacher
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
