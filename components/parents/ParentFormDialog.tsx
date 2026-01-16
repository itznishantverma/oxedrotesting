'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CreateParentInput, IncomeBracket, Parent } from '@/lib/types/parents';
import { toast } from 'sonner';

interface ParentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (parent: Parent, credentials?: { unique_id: string; password: string }) => void;
  parent?: Parent | null;
}

export function ParentFormDialog({
  open,
  onOpenChange,
  onSuccess,
  parent,
}: ParentFormDialogProps) {
  const isEditing = !!parent;
  const [loading, setLoading] = useState(false);
  const [createAccount, setCreateAccount] = useState(false);

  const [formData, setFormData] = useState<CreateParentInput>({
    first_name: parent?.first_name || '',
    last_name: parent?.last_name || '',
    middle_name: parent?.middle_name || '',
    gender: parent?.gender || '',
    date_of_birth: parent?.date_of_birth || '',
    occupation: parent?.occupation || '',
    education: parent?.education || '',
    income_bracket: parent?.income_bracket || undefined,
    aadhar_number: parent?.aadhar_number || '',
    personal_email: parent?.personal_email || '',
    office_email: parent?.office_email || '',
    phone_primary: parent?.phone_primary || '',
    phone_alternate: parent?.phone_alternate || '',
    whatsapp_number: parent?.whatsapp_number || '',
    address_line1: parent?.address_line1 || '',
    address_line2: parent?.address_line2 || '',
    city: parent?.city || '',
    state: parent?.state || '',
    country: parent?.country || 'India',
    pincode: parent?.pincode || '',
    office_address_line1: parent?.office_address_line1 || '',
    office_address_line2: parent?.office_address_line2 || '',
    office_city: parent?.office_city || '',
    office_state: parent?.office_state || '',
    office_country: parent?.office_country || '',
    office_pincode: parent?.office_pincode || '',
    emergency_contact_name: parent?.emergency_contact_name || '',
    emergency_contact_phone: parent?.emergency_contact_phone || '',
    emergency_contact_relation: parent?.emergency_contact_relation || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.first_name || !formData.last_name) {
      toast.error('First name and last name are required');
      return;
    }

    if (!formData.personal_email && !formData.phone_primary) {
      toast.error('At least one contact method (email or phone) is required');
      return;
    }

    setLoading(true);
    try {
      if (isEditing) {
        const response = await fetch(`/api/parents/${parent.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formData, id: parent.id }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Failed to update parent');
        }

        toast.success('Parent updated successfully');
        onSuccess(result.data);
      } else {
        const response = await fetch('/api/parents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formData, create_account: createAccount }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Failed to create parent');
        }

        toast.success(result.message || 'Parent created successfully');
        onSuccess(result.parent, result.credentials);
      }

      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Parent' : 'Add New Parent'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs defaultValue="personal" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="personal">Personal</TabsTrigger>
              <TabsTrigger value="contact">Contact</TabsTrigger>
              <TabsTrigger value="address">Address</TabsTrigger>
              <TabsTrigger value="other">Other</TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="space-y-4 mt-4">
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
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="date_of_birth">Date of Birth</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="occupation">Occupation</Label>
                  <Input
                    id="occupation"
                    value={formData.occupation}
                    onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="education">Education</Label>
                  <Input
                    id="education"
                    value={formData.education}
                    onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="income_bracket">Income Bracket</Label>
                  <Select
                    value={formData.income_bracket}
                    onValueChange={(value) => setFormData({ ...formData, income_bracket: value as IncomeBracket })}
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

              {!isEditing && !parent && (
                <div className="flex items-center space-x-2 p-4 bg-muted rounded-lg">
                  <Checkbox
                    id="create_account"
                    checked={createAccount}
                    onCheckedChange={(checked) => setCreateAccount(checked as boolean)}
                  />
                  <Label htmlFor="create_account" className="cursor-pointer">
                    Create login account for this parent
                  </Label>
                </div>
              )}
            </TabsContent>

            <TabsContent value="contact" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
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
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="phone_primary">Primary Phone</Label>
                  <Input
                    id="phone_primary"
                    value={formData.phone_primary}
                    onChange={(e) => setFormData({ ...formData, phone_primary: e.target.value })}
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
                <div>
                  <Label htmlFor="whatsapp_number">WhatsApp Number</Label>
                  <Input
                    id="whatsapp_number"
                    value={formData.whatsapp_number}
                    onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2 p-4 bg-muted rounded-lg">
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

            <TabsContent value="address" className="space-y-4 mt-4">
              <div className="space-y-2">
                <h4 className="font-medium">Residential Address</h4>
                <div className="space-y-4">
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
              </div>

              <div className="space-y-2 p-4 bg-muted rounded-lg">
                <h4 className="font-medium">Office Address</h4>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="office_address_line1">Address Line 1</Label>
                    <Input
                      id="office_address_line1"
                      value={formData.office_address_line1}
                      onChange={(e) => setFormData({ ...formData, office_address_line1: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="office_address_line2">Address Line 2</Label>
                    <Input
                      id="office_address_line2"
                      value={formData.office_address_line2}
                      onChange={(e) => setFormData({ ...formData, office_address_line2: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="office_city">City</Label>
                      <Input
                        id="office_city"
                        value={formData.office_city}
                        onChange={(e) => setFormData({ ...formData, office_city: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="office_state">State</Label>
                      <Input
                        id="office_state"
                        value={formData.office_state}
                        onChange={(e) => setFormData({ ...formData, office_state: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="office_country">Country</Label>
                      <Input
                        id="office_country"
                        value={formData.office_country}
                        onChange={(e) => setFormData({ ...formData, office_country: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="office_pincode">Pincode</Label>
                      <Input
                        id="office_pincode"
                        value={formData.office_pincode}
                        onChange={(e) => setFormData({ ...formData, office_pincode: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="other" className="space-y-4 mt-4">
              <p className="text-sm text-muted-foreground">
                Additional information and documents can be added here.
              </p>
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : isEditing ? 'Update Parent' : 'Create Parent'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
