'use client';

import { useState, useEffect } from 'react';
import { Loader2, Plus, X, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import { useAcademicYears, useAcademicSections } from '@/hooks/api';
import { useMutateCache } from '@/lib/swr';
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
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  StudentCreationData,
  ParentAccountData,
  GeneratedCredentials,
  IDSuggestions,
  EnrollmentData,
} from '@/lib/types/account-creation';
import { ParentSearchDialog } from '@/components/parents/ParentSearchDialog';
import { ParentSearchResult } from '@/lib/types/parents';
import { CredentialsExportDialog } from './CredentialsExportDialog';

interface AddStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AddStudentDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddStudentDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState(false);
  const [credentials, setCredentials] = useState<GeneratedCredentials[] | null>(null);
  const [idSuggestions, setIdSuggestions] = useState<IDSuggestions | null>(null);
  const [parents, setParents] = useState<ParentAccountData[]>([]);
  const [showParentSearch, setShowParentSearch] = useState(false);
  const [activeParentIndex, setActiveParentIndex] = useState<number | null>(null);
  const [suggestedRollNumber, setSuggestedRollNumber] = useState<number | null>(null);

  const { academicYears, isLoading: loadingAcademicYears } = useAcademicYears();
  const { sections, isLoading: loadingSections } = useAcademicSections();
  const { mutateStudents } = useMutateCache();
  const loadingAcademicData = loadingAcademicYears || loadingSections;

  const [formData, setFormData] = useState<StudentCreationData>({
    first_name: '',
    middle_name: '',
    last_name: '',
    email: '',
    password: '',
    date_of_birth: '',
    gender: undefined,
    blood_group: undefined,
    category: undefined,
    nationality: 'Indian',
    religion: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    phone: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: '',
    photo_url: '',
    previous_school: '',
    previous_class: '',
    transfer_certificate_number: '',
    aadhar_number: '',
    birth_certificate_number: '',
    medical_conditions: '',
    allergies: '',
    special_needs: '',
    create_parents: false,
    parents: [],
  });

  useEffect(() => {
    if (open) {
      fetchIdSuggestions();
    }
  }, [open]);

  const fetchIdSuggestions = async () => {
    setLoadingIds(true);
    try {
      const response = await fetch('/api/students/suggestions');
      if (response.ok) {
        const data = await response.json();
        setIdSuggestions(data);
      }
    } catch (error) {
      console.error('Error fetching ID suggestions:', error);
    } finally {
      setLoadingIds(false);
    }
  };

  const fetchRollNumberSuggestion = async (sectionId: string, academicYearId: string) => {
    try {
      const response = await fetch(
        `/api/enrollments/available-roll-numbers?section_id=${sectionId}&academic_year_id=${academicYearId}`
      );
      if (response.ok) {
        const result = await response.json();
        setSuggestedRollNumber(result.suggested_roll_number);
        if (result.suggested_roll_number && !formData.enrollment?.roll_number) {
          setFormData({
            ...formData,
            enrollment: {
              ...formData.enrollment,
              academic_year_id: academicYearId,
              academic_section_id: sectionId,
              roll_number: result.suggested_roll_number,
            } as EnrollmentData,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching roll number suggestion:', error);
    }
  };

  const addNewParent = () => {
    setParents([
      ...parents,
      {
        relationship: 'father',
        is_primary: parents.length === 0,
        create_account: false,
        use_existing: false,
      },
    ]);
  };

  const removeParent = (index: number) => {
    const newParents = parents.filter((_, i) => i !== index);
    if (newParents.length > 0 && !newParents.some(p => p.is_primary)) {
      newParents[0].is_primary = true;
    }
    setParents(newParents);
  };

  const updateParent = (index: number, updates: Partial<ParentAccountData>) => {
    const newParents = [...parents];
    newParents[index] = { ...newParents[index], ...updates };

    if (updates.is_primary) {
      newParents.forEach((p, i) => {
        if (i !== index) p.is_primary = false;
      });
    }

    setParents(newParents);
  };

  const handleSelectExistingParent = (parent: ParentSearchResult) => {
    if (activeParentIndex !== null) {
      updateParent(activeParentIndex, {
        use_existing: true,
        existing_parent_id: parent.id,
        first_name: parent.first_name,
        last_name: parent.last_name,
        personal_email: parent.personal_email || undefined,
        phone_primary: parent.phone_primary || undefined,
      });
    }
    setShowParentSearch(false);
    setActiveParentIndex(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error('You must be logged in to create students');
      }

      if (parents.length === 0) {
        throw new Error('At least one parent/guardian is required');
      }

      for (let i = 0; i < parents.length; i++) {
        const parent = parents[i];
        if (!parent.use_existing) {
          if (!parent.first_name || !parent.last_name) {
            throw new Error(`Parent ${i + 1}: First name and last name are required`);
          }
          if (!parent.personal_email && !parent.phone_primary) {
            throw new Error(`Parent ${i + 1}: At least one contact method (email or phone) is required`);
          }

          // Email format validation
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (parent.personal_email && !emailRegex.test(parent.personal_email)) {
            throw new Error(`Parent ${i + 1}: Invalid personal email format`);
          }
          if (parent.office_email && !emailRegex.test(parent.office_email)) {
            throw new Error(`Parent ${i + 1}: Invalid office email format`);
          }

          // Phone number validation (10 digits)
          const phoneRegex = /^\d{10}$/;
          if (parent.phone_primary && !phoneRegex.test(parent.phone_primary.replace(/\D/g, ''))) {
            throw new Error(`Parent ${i + 1}: Primary phone must be 10 digits`);
          }
          if (parent.phone_alternate && !phoneRegex.test(parent.phone_alternate.replace(/\D/g, ''))) {
            throw new Error(`Parent ${i + 1}: Alternate phone must be 10 digits`);
          }
          if (parent.whatsapp_number && !phoneRegex.test(parent.whatsapp_number.replace(/\D/g, ''))) {
            throw new Error(`Parent ${i + 1}: WhatsApp number must be 10 digits`);
          }
          if (parent.emergency_contact_phone && !phoneRegex.test(parent.emergency_contact_phone.replace(/\D/g, ''))) {
            throw new Error(`Parent ${i + 1}: Emergency contact phone must be 10 digits`);
          }

          // Aadhar validation (must be exactly 12 digits if provided)
          if (parent.aadhar_number) {
            const aadharDigits = parent.aadhar_number.replace(/\D/g, '');
            if (aadharDigits.length !== 12) {
              throw new Error(`Parent ${i + 1}: Aadhar number must be exactly 12 digits`);
            }
          }

          // Date of birth validation (must be in the past)
          if (parent.date_of_birth) {
            const dob = new Date(parent.date_of_birth);
            const today = new Date();
            if (dob >= today) {
              throw new Error(`Parent ${i + 1}: Date of birth must be in the past`);
            }
          }

          // Pincode validation (6 digits for India)
          const pincodeRegex = /^\d{6}$/;
          if (parent.pincode && !pincodeRegex.test(parent.pincode)) {
            throw new Error(`Parent ${i + 1}: Pincode must be 6 digits`);
          }
          if (parent.office_pincode && !pincodeRegex.test(parent.office_pincode)) {
            throw new Error(`Parent ${i + 1}: Office pincode must be 6 digits`);
          }
        }
        if (!parent.relationship) {
          throw new Error(`Parent ${i + 1}: Relationship is required`);
        }
      }

      const requestData: StudentCreationData = {
        ...formData,
        create_parents: parents.length > 0,
        parents,
      };

      const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-student-with-parent`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to create student');
      }

      mutateStudents();

      if (result.credentials && result.credentials.length > 0) {
        setCredentials(result.credentials);
      } else {
        toast({
          title: 'Success',
          description: 'Student created successfully',
        });
        onSuccess();
        handleClose();
      }
    } catch (error: any) {
      console.error('Error creating student:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create student',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      first_name: '',
      middle_name: '',
      last_name: '',
      email: '',
      password: '',
      date_of_birth: '',
      gender: undefined,
      blood_group: undefined,
      category: undefined,
      nationality: 'Indian',
      religion: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      country: 'India',
      pincode: '',
      phone: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      emergency_contact_relation: '',
      photo_url: '',
      previous_school: '',
      previous_class: '',
      transfer_certificate_number: '',
      aadhar_number: '',
      birth_certificate_number: '',
      medical_conditions: '',
      allergies: '',
      special_needs: '',
      create_parents: false,
      parents: [],
    });
    setParents([]);
    setCredentials(null);
    onOpenChange(false);
  };

  if (credentials) {
    return (
      <CredentialsExportDialog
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
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Student</DialogTitle>
            <DialogDescription>
              Create a new student record. Enrollment can be added later.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="address">Address</TabsTrigger>
                <TabsTrigger value="parents">Parents</TabsTrigger>
                <TabsTrigger value="enrollment">Enrollment</TabsTrigger>
                <TabsTrigger value="other">Other</TabsTrigger>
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

                <div className="grid grid-cols-2 gap-4">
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
                    <Label htmlFor="gender">Gender</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value: any) => setFormData({ ...formData, gender: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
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
                        <SelectItem value="A+">A+</SelectItem>
                        <SelectItem value="A-">A-</SelectItem>
                        <SelectItem value="B+">B+</SelectItem>
                        <SelectItem value="B-">B-</SelectItem>
                        <SelectItem value="O+">O+</SelectItem>
                        <SelectItem value="O-">O-</SelectItem>
                        <SelectItem value="AB+">AB+</SelectItem>
                        <SelectItem value="AB-">AB-</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value: any) => setFormData({ ...formData, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="obc">OBC</SelectItem>
                        <SelectItem value="sc">SC</SelectItem>
                        <SelectItem value="st">ST</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="aadhar_number">Aadhar Number</Label>
                    <Input
                      id="aadhar_number"
                      value={formData.aadhar_number}
                      onChange={(e) => setFormData({ ...formData, aadhar_number: e.target.value })}
                      maxLength={12}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="address" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="address_line1">Address Line 1 *</Label>
                    <Input
                      id="address_line1"
                      value={formData.address_line1}
                      onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                      required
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
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="state">State *</Label>
                      <Input
                        id="state"
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        required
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
                      <Label htmlFor="pincode">Pincode *</Label>
                      <Input
                        id="pincode"
                        value={formData.pincode}
                        onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-4 border-t">
                  <h4 className="font-medium">Emergency Contact</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="emergency_contact_name">Name *</Label>
                      <Input
                        id="emergency_contact_name"
                        value={formData.emergency_contact_name}
                        onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="emergency_contact_phone">Phone *</Label>
                      <Input
                        id="emergency_contact_phone"
                        value={formData.emergency_contact_phone}
                        onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="emergency_contact_relation">Relation *</Label>
                      <Input
                        id="emergency_contact_relation"
                        value={formData.emergency_contact_relation}
                        onChange={(e) => setFormData({ ...formData, emergency_contact_relation: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="parents" className="space-y-4 mt-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-medium">Parents/Guardians</h3>
                    <p className="text-sm text-muted-foreground">
                      At least one parent or guardian is required
                    </p>
                  </div>
                  <Button type="button" onClick={addNewParent} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Parent
                  </Button>
                </div>

                {parents.length === 0 && (
                  <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No parents added yet. Click &quot;Add Parent&quot; to begin.</p>
                    </CardContent>
                  </Card>
                )}

                <div className="space-y-4">
                  {parents.map((parent, index) => (
                    <Card key={index}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">Parent {index + 1}</h4>
                            {parent.is_primary && (
                              <Badge variant="default">Primary</Badge>
                            )}
                            {parent.use_existing && (
                              <Badge variant="secondary">Existing</Badge>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeParent(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="space-y-4">
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant={parent.use_existing ? "outline" : "secondary"}
                              size="sm"
                              onClick={() => updateParent(index, { use_existing: false, existing_parent_id: undefined })}
                            >
                              <UserPlus className="h-4 w-4 mr-2" />
                              Create New
                            </Button>
                            <Button
                              type="button"
                              variant={parent.use_existing ? "secondary" : "outline"}
                              size="sm"
                              onClick={() => {
                                setActiveParentIndex(index);
                                setShowParentSearch(true);
                              }}
                            >
                              <Users className="h-4 w-4 mr-2" />
                              Link Existing
                            </Button>
                          </div>

                          {parent.use_existing && parent.existing_parent_id ? (
                            <div className="p-3 bg-muted rounded-lg">
                              <p className="font-medium">
                                {parent.first_name} {parent.last_name}
                              </p>
                              {parent.personal_email && (
                                <p className="text-sm text-muted-foreground">{parent.personal_email}</p>
                              )}
                              {parent.phone_primary && (
                                <p className="text-sm text-muted-foreground">{parent.phone_primary}</p>
                              )}
                            </div>
                          ) : (
                            <Accordion type="multiple" defaultValue={["basic"]} className="w-full">
                              <AccordionItem value="basic">
                                <AccordionTrigger>Basic Information *</AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-4">
                                  <div className="grid grid-cols-3 gap-4">
                                    <div>
                                      <Label>First Name *</Label>
                                      <Input
                                        value={parent.first_name || ''}
                                        onChange={(e) => updateParent(index, { first_name: e.target.value })}
                                        required
                                      />
                                    </div>
                                    <div>
                                      <Label>Middle Name</Label>
                                      <Input
                                        value={parent.middle_name || ''}
                                        onChange={(e) => updateParent(index, { middle_name: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Last Name *</Label>
                                      <Input
                                        value={parent.last_name || ''}
                                        onChange={(e) => updateParent(index, { last_name: e.target.value })}
                                        required
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-3 gap-4">
                                    <div>
                                      <Label>Gender</Label>
                                      <Select
                                        value={parent.gender || ''}
                                        onValueChange={(value) => updateParent(index, { gender: value })}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select gender" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="male">Male</SelectItem>
                                          <SelectItem value="female">Female</SelectItem>
                                          <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div>
                                      <Label>Date of Birth</Label>
                                      <Input
                                        type="date"
                                        value={parent.date_of_birth || ''}
                                        onChange={(e) => updateParent(index, { date_of_birth: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Aadhar Number</Label>
                                      <Input
                                        value={parent.aadhar_number || ''}
                                        onChange={(e) => updateParent(index, { aadhar_number: e.target.value })}
                                        maxLength={12}
                                        placeholder="12-digit number"
                                      />
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>

                              <AccordionItem value="contact">
                                <AccordionTrigger>Contact Information</AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Personal Email</Label>
                                      <Input
                                        type="email"
                                        value={parent.personal_email || ''}
                                        onChange={(e) => updateParent(index, { personal_email: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Office Email</Label>
                                      <Input
                                        type="email"
                                        value={parent.office_email || ''}
                                        onChange={(e) => updateParent(index, { office_email: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-3 gap-4">
                                    <div>
                                      <Label>Primary Phone</Label>
                                      <Input
                                        value={parent.phone_primary || ''}
                                        onChange={(e) => updateParent(index, { phone_primary: e.target.value })}
                                        placeholder="10-digit number"
                                      />
                                    </div>
                                    <div>
                                      <Label>Alternate Phone</Label>
                                      <Input
                                        value={parent.phone_alternate || ''}
                                        onChange={(e) => updateParent(index, { phone_alternate: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>WhatsApp Number</Label>
                                      <Input
                                        value={parent.whatsapp_number || ''}
                                        onChange={(e) => updateParent(index, { whatsapp_number: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    * At least one contact method (email or phone) is required
                                  </p>
                                </AccordionContent>
                              </AccordionItem>

                              <AccordionItem value="professional">
                                <AccordionTrigger>Professional Information</AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Occupation</Label>
                                      <Input
                                        value={parent.occupation || ''}
                                        onChange={(e) => updateParent(index, { occupation: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Education</Label>
                                      <Input
                                        value={parent.education || ''}
                                        onChange={(e) => updateParent(index, { education: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Label>Income Bracket</Label>
                                    <Select
                                      value={parent.income_bracket || ''}
                                      onValueChange={(value) => updateParent(index, { income_bracket: value })}
                                    >
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select income bracket" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Below 2 Lakhs">Below 2 Lakhs</SelectItem>
                                        <SelectItem value="2-5 Lakhs">2-5 Lakhs</SelectItem>
                                        <SelectItem value="5-10 Lakhs">5-10 Lakhs</SelectItem>
                                        <SelectItem value="10-25 Lakhs">10-25 Lakhs</SelectItem>
                                        <SelectItem value="Above 25 Lakhs">Above 25 Lakhs</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>

                              <AccordionItem value="residential">
                                <AccordionTrigger>Residential Address</AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-4">
                                  <div>
                                    <Label>Address Line 1</Label>
                                    <Input
                                      value={parent.address_line1 || ''}
                                      onChange={(e) => updateParent(index, { address_line1: e.target.value })}
                                    />
                                  </div>
                                  <div>
                                    <Label>Address Line 2</Label>
                                    <Input
                                      value={parent.address_line2 || ''}
                                      onChange={(e) => updateParent(index, { address_line2: e.target.value })}
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>City</Label>
                                      <Input
                                        value={parent.city || ''}
                                        onChange={(e) => updateParent(index, { city: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>State</Label>
                                      <Input
                                        value={parent.state || ''}
                                        onChange={(e) => updateParent(index, { state: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Country</Label>
                                      <Input
                                        value={parent.country || 'India'}
                                        onChange={(e) => updateParent(index, { country: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Pincode</Label>
                                      <Input
                                        value={parent.pincode || ''}
                                        onChange={(e) => updateParent(index, { pincode: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>

                              <AccordionItem value="office">
                                <AccordionTrigger>Office Address (Optional)</AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-4">
                                  <div>
                                    <Label>Office Address Line 1</Label>
                                    <Input
                                      value={parent.office_address_line1 || ''}
                                      onChange={(e) => updateParent(index, { office_address_line1: e.target.value })}
                                    />
                                  </div>
                                  <div>
                                    <Label>Office Address Line 2</Label>
                                    <Input
                                      value={parent.office_address_line2 || ''}
                                      onChange={(e) => updateParent(index, { office_address_line2: e.target.value })}
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Office City</Label>
                                      <Input
                                        value={parent.office_city || ''}
                                        onChange={(e) => updateParent(index, { office_city: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Office State</Label>
                                      <Input
                                        value={parent.office_state || ''}
                                        onChange={(e) => updateParent(index, { office_state: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Office Country</Label>
                                      <Input
                                        value={parent.office_country || ''}
                                        onChange={(e) => updateParent(index, { office_country: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Office Pincode</Label>
                                      <Input
                                        value={parent.office_pincode || ''}
                                        onChange={(e) => updateParent(index, { office_pincode: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>

                              <AccordionItem value="emergency">
                                <AccordionTrigger>Emergency Contact</AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Emergency Contact Name</Label>
                                      <Input
                                        value={parent.emergency_contact_name || ''}
                                        onChange={(e) => updateParent(index, { emergency_contact_name: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <Label>Emergency Contact Phone</Label>
                                      <Input
                                        value={parent.emergency_contact_phone || ''}
                                        onChange={(e) => updateParent(index, { emergency_contact_phone: e.target.value })}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Label>Emergency Contact Relation</Label>
                                    <Input
                                      value={parent.emergency_contact_relation || ''}
                                      onChange={(e) => updateParent(index, { emergency_contact_relation: e.target.value })}
                                    />
                                  </div>
                                </AccordionContent>
                              </AccordionItem>

                              {parent.create_account && (
                                <AccordionItem value="account">
                                  <AccordionTrigger>Login Account Details</AccordionTrigger>
                                  <AccordionContent className="space-y-4 pt-4">
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <Label>Account Email</Label>
                                        <Input
                                          type="email"
                                          placeholder="Leave empty for auto-generation"
                                          value={parent.email || ''}
                                          onChange={(e) => updateParent(index, { email: e.target.value })}
                                        />
                                        <p className="text-xs text-muted-foreground mt-1">
                                          Email for login account
                                        </p>
                                      </div>
                                      <div>
                                        <Label>Account Password</Label>
                                        <Input
                                          type="password"
                                          placeholder="Leave empty for auto-generation"
                                          value={parent.password || ''}
                                          onChange={(e) => updateParent(index, { password: e.target.value })}
                                        />
                                        <p className="text-xs text-muted-foreground mt-1">
                                          Password for login account
                                        </p>
                                      </div>
                                    </div>
                                  </AccordionContent>
                                </AccordionItem>
                              )}
                            </Accordion>
                          )}

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label>Relationship *</Label>
                              <Select
                                value={parent.relationship}
                                onValueChange={(value: any) => updateParent(index, { relationship: value })}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="father">Father</SelectItem>
                                  <SelectItem value="mother">Mother</SelectItem>
                                  <SelectItem value="guardian">Guardian</SelectItem>
                                  <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex items-end gap-4">
                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id={`primary-${index}`}
                                  checked={parent.is_primary}
                                  onCheckedChange={(checked) => updateParent(index, { is_primary: checked as boolean })}
                                />
                                <Label htmlFor={`primary-${index}`} className="cursor-pointer">
                                  Primary Contact
                                </Label>
                              </div>
                              {!parent.use_existing && (
                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`account-${index}`}
                                    checked={parent.create_account}
                                    onCheckedChange={(checked) => updateParent(index, { create_account: checked as boolean })}
                                  />
                                  <Label htmlFor={`account-${index}`} className="cursor-pointer">
                                    Create Account
                                  </Label>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="enrollment" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Enrollment Information (Optional)</h4>
                    <p className="text-sm text-muted-foreground">
                      You can add enrollment details now or after creating the student
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="academic_year">Academic Year</Label>
                      <Select
                        value={formData.enrollment?.academic_year_id || ''}
                        onValueChange={(value) => {
                          const newEnrollment: Partial<EnrollmentData> = formData.enrollment
                            ? { ...formData.enrollment, academic_year_id: value }
                            : { academic_year_id: value };
                          setFormData({
                            ...formData,
                            enrollment: newEnrollment as EnrollmentData,
                          });
                          if (value && formData.enrollment?.academic_section_id) {
                            fetchRollNumberSuggestion(formData.enrollment.academic_section_id, value);
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select academic year" />
                        </SelectTrigger>
                        <SelectContent>
                          {loadingAcademicData ? (
                            <SelectItem value="loading" disabled>Loading...</SelectItem>
                          ) : academicYears.length === 0 ? (
                            <SelectItem value="none" disabled>No academic years available</SelectItem>
                          ) : (
                            academicYears.map((year) => (
                              <SelectItem key={year.id} value={year.id}>
                                {year.year_name} {year.is_current ? '(Current)' : ''}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="section">Class & Section</Label>
                      <Select
                        value={formData.enrollment?.academic_section_id || ''}
                        onValueChange={(value) => {
                          const newEnrollment: Partial<EnrollmentData> = formData.enrollment
                            ? { ...formData.enrollment, academic_section_id: value }
                            : { academic_section_id: value };
                          setFormData({
                            ...formData,
                            enrollment: newEnrollment as EnrollmentData,
                          });
                          if (value && formData.enrollment?.academic_year_id) {
                            fetchRollNumberSuggestion(value, formData.enrollment.academic_year_id);
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select class & section" />
                        </SelectTrigger>
                        <SelectContent>
                          {sections.length === 0 ? (
                            <SelectItem value="none" disabled>No sections available</SelectItem>
                          ) : (
                            sections.map((section) => (
                              <SelectItem key={section.id} value={section.id}>
                                {section.academic_classes?.class_name} - {section.section_name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="roll_number">Roll Number</Label>
                      <Input
                        id="roll_number"
                        type="number"
                        placeholder={suggestedRollNumber ? `Suggested: ${suggestedRollNumber}` : "Auto-assigned if empty"}
                        value={formData.enrollment?.roll_number || ''}
                        onChange={(e) => {
                          const newEnrollment: Partial<EnrollmentData> = formData.enrollment
                            ? { ...formData.enrollment, roll_number: parseInt(e.target.value) || undefined }
                            : { roll_number: parseInt(e.target.value) || undefined };
                          setFormData({
                            ...formData,
                            enrollment: newEnrollment as EnrollmentData,
                          });
                        }}
                      />
                      {suggestedRollNumber && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Next available: {suggestedRollNumber}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="enrollment_date">Enrollment Date</Label>
                      <Input
                        id="enrollment_date"
                        type="date"
                        value={formData.enrollment?.enrollment_date || new Date().toISOString().split('T')[0]}
                        onChange={(e) => {
                          const newEnrollment: Partial<EnrollmentData> = formData.enrollment
                            ? { ...formData.enrollment, enrollment_date: e.target.value }
                            : { enrollment_date: e.target.value };
                          setFormData({
                            ...formData,
                            enrollment: newEnrollment as EnrollmentData,
                          });
                        }}
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="other" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="previous_school">Previous School</Label>
                    <Input
                      id="previous_school"
                      value={formData.previous_school}
                      onChange={(e) => setFormData({ ...formData, previous_school: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="medical_conditions">Medical Conditions</Label>
                    <Input
                      id="medical_conditions"
                      value={formData.medical_conditions}
                      onChange={(e) => setFormData({ ...formData, medical_conditions: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="allergies">Allergies</Label>
                    <Input
                      id="allergies"
                      value={formData.allergies}
                      onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="special_needs">Special Needs</Label>
                    <Input
                      id="special_needs"
                      value={formData.special_needs}
                      onChange={(e) => setFormData({ ...formData, special_needs: e.target.value })}
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading || parents.length === 0}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Student
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ParentSearchDialog
        open={showParentSearch}
        onOpenChange={setShowParentSearch}
        onSelect={handleSelectExistingParent}
        excludeParentIds={parents
          .filter(p => p.use_existing && p.existing_parent_id)
          .map(p => p.existing_parent_id!)}
      />
    </>
  );
}
