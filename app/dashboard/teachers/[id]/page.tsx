'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Edit,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  Building2,
  Calendar,
  CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import { useModulePermissions } from '@/hooks/usePermissions';
import { useToast } from '@/hooks/use-toast';
import { TeacherEditDialog } from '@/components/teachers/TeacherEditDialog';
import { DeleteTeacherDialog } from '@/components/teachers/DeleteTeacherDialog';
import { TeacherAssignmentsTab } from '@/components/teachers/TeacherAssignmentsTab';
import {
  TeacherWithDetails,
  getTeacherFullName,
  getTeacherInitials,
  getEmploymentStatusBadgeColor,
} from '@/lib/types/teachers';

interface PermissionsData {
  canUpdate: boolean;
  viewFields: string[];
  updateFields: string[];
  isSuperAdmin?: boolean;
}

function TeacherDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const teacherId = params.id as string;

  const [teacher, setTeacher] = useState<TeacherWithDetails | null>(null);
  const [permissions, setPermissions] = useState<PermissionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const { permissions: modulePermissions } = useModulePermissions('TEACHERS');

  const canEdit = modulePermissions && modulePermissions['update'] !== undefined;
  const canDelete = modulePermissions && modulePermissions['delete'] !== undefined;

  const fetchTeacher = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/teachers/${teacherId}`);
      const result = await response.json();

      if (response.ok && result.data) {
        setTeacher(result.data);

        const viewFields = result.permissions?.viewFields || ['*'];
        const updateFields = result.permissions?.updateFields || ['*'];

        setPermissions({
          canUpdate: canEdit || false,
          viewFields,
          updateFields,
          isSuperAdmin: result.permissions?.isSuperAdmin || false,
        });
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to load teacher',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error fetching teacher:', error);
      toast({
        title: 'Error',
        description: 'Failed to load teacher details',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [teacherId, toast, canEdit]);

  useEffect(() => {
    fetchTeacher();
  }, [fetchTeacher]);

  const handleEditSuccess = useCallback(() => {
    fetchTeacher();
  }, [fetchTeacher]);

  const handleDelete = useCallback(async () => {
    if (!teacher) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/teachers/${teacher.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Teacher deleted successfully',
        });
        router.push('/dashboard/teachers');
      } else {
        const result = await response.json();
        toast({
          title: 'Error',
          description: result.error || 'Failed to delete teacher',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error deleting teacher:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete teacher',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  }, [teacher, router, toast]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-muted-foreground mb-4">Teacher not found</p>
        <Button onClick={() => router.push('/dashboard/teachers')}>
          Back to Teachers
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/dashboard/teachers')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{getTeacherFullName(teacher)}</h1>
            <p className="text-muted-foreground font-mono">{teacher.employee_id}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Button onClick={() => setShowEditDialog(true)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
          )}
          {canDelete && (
            <Button variant="destructive" onClick={() => setShowDeleteDialog(true)}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="h-24 w-24 mb-4">
                <AvatarImage src={teacher.photo_url || undefined} />
                <AvatarFallback className="text-2xl">
                  {getTeacherInitials(teacher)}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-xl font-semibold">{getTeacherFullName(teacher)}</h2>
              <p className="text-muted-foreground">{teacher.designation}</p>
              <Badge
                variant="outline"
                className={`mt-2 ${getEmploymentStatusBadgeColor(teacher.employment_status)}`}
              >
                {teacher.employment_status.replace('_', ' ')}
              </Badge>

              <div className="w-full mt-6 space-y-3 text-left">
                {teacher.department && (
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span>{teacher.department}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>Joined: {new Date(teacher.joining_date).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                  <span>{teacher.employment_types?.name || 'Unknown Type'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{teacher.phone_primary}</span>
                </div>
                {teacher.personal_email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate">{teacher.personal_email}</span>
                  </div>
                )}
              </div>

              <div className="w-full mt-4 pt-4 border-t">
                {teacher.user_id ? (
                  <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                    Account Active
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-gray-100 text-gray-600 border-gray-200">
                    No Login Account
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <Tabs defaultValue="personal">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="personal">Personal</TabsTrigger>
              <TabsTrigger value="employment">Employment</TabsTrigger>
              <TabsTrigger value="assignments">Assignments</TabsTrigger>
              <TabsTrigger value="contact">Contact</TabsTrigger>
              <TabsTrigger value="qualifications">Qualifications</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Personal Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><span className="text-muted-foreground">Date of Birth:</span> <span className="font-medium ml-2">{new Date(teacher.date_of_birth).toLocaleDateString()}</span></div>
                    <div><span className="text-muted-foreground">Gender:</span> <span className="font-medium ml-2 capitalize">{teacher.gender}</span></div>
                    <div><span className="text-muted-foreground">Blood Group:</span> <span className="font-medium ml-2">{teacher.blood_group || '-'}</span></div>
                    <div><span className="text-muted-foreground">Nationality:</span> <span className="font-medium ml-2">{teacher.nationality || '-'}</span></div>
                    <div><span className="text-muted-foreground">Religion:</span> <span className="font-medium ml-2">{teacher.religion || '-'}</span></div>
                    <div><span className="text-muted-foreground">Marital Status:</span> <span className="font-medium ml-2 capitalize">{teacher.marital_status || '-'}</span></div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="employment" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Employment Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><span className="text-muted-foreground">Employment Type:</span> <span className="font-medium ml-2">{teacher.employment_types?.name || '-'}</span></div>
                    <div><span className="text-muted-foreground">Designation:</span> <span className="font-medium ml-2">{teacher.designation}</span></div>
                    <div><span className="text-muted-foreground">Department:</span> <span className="font-medium ml-2">{teacher.department || '-'}</span></div>
                    <div><span className="text-muted-foreground">Status:</span> <span className="font-medium ml-2 capitalize">{teacher.employment_status.replace('_', ' ')}</span></div>
                    <div><span className="text-muted-foreground">Joining Date:</span> <span className="font-medium ml-2">{new Date(teacher.joining_date).toLocaleDateString()}</span></div>
                    <div><span className="text-muted-foreground">Experience:</span> <span className="font-medium ml-2">{teacher.total_experience_years ? `${teacher.total_experience_years} years` : '-'}</span></div>
                    {teacher.previous_school_name && (
                      <>
                        <div><span className="text-muted-foreground">Previous School:</span> <span className="font-medium ml-2">{teacher.previous_school_name}</span></div>
                        <div><span className="text-muted-foreground">Previous Designation:</span> <span className="font-medium ml-2">{teacher.previous_designation || '-'}</span></div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="assignments" className="mt-4">
              <TeacherAssignmentsTab teacher={teacher} canUpdate={canEdit ?? false} />
            </TabsContent>

            <TabsContent value="contact" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><span className="text-muted-foreground">Primary Phone:</span> <span className="font-medium ml-2">{teacher.phone_primary}</span></div>
                    <div><span className="text-muted-foreground">Alternate Phone:</span> <span className="font-medium ml-2">{teacher.phone_alternate || '-'}</span></div>
                    <div><span className="text-muted-foreground">Personal Email:</span> <span className="font-medium ml-2">{teacher.personal_email || '-'}</span></div>
                    <div><span className="text-muted-foreground">Office Email:</span> <span className="font-medium ml-2">{teacher.office_email || '-'}</span></div>
                    <div><span className="text-muted-foreground">WhatsApp:</span> <span className="font-medium ml-2">{teacher.whatsapp_number || '-'}</span></div>
                  </div>
                  {teacher.address_line1 && (
                    <div className="pt-4 border-t">
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <MapPin className="h-4 w-4" /> Address
                      </h4>
                      <p className="text-sm">
                        {teacher.address_line1}
                        {teacher.address_line2 && `, ${teacher.address_line2}`}
                        <br />
                        {[teacher.city, teacher.state, teacher.pincode].filter(Boolean).join(', ')}
                        {teacher.country && `, ${teacher.country}`}
                      </p>
                    </div>
                  )}
                  {teacher.emergency_contact_name && (
                    <div className="pt-4 border-t">
                      <h4 className="font-medium mb-2">Emergency Contact</h4>
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div><span className="text-muted-foreground">Name:</span> <span className="font-medium ml-2">{teacher.emergency_contact_name}</span></div>
                        <div><span className="text-muted-foreground">Phone:</span> <span className="font-medium ml-2">{teacher.emergency_contact_phone}</span></div>
                        <div><span className="text-muted-foreground">Relation:</span> <span className="font-medium ml-2">{teacher.emergency_contact_relation}</span></div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="qualifications" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" /> Qualifications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div><span className="text-muted-foreground">Highest Qualification:</span> <span className="font-medium ml-2">{teacher.highest_qualification || '-'}</span></div>
                    <div><span className="text-muted-foreground">Specialization:</span> <span className="font-medium ml-2">{teacher.specialization || '-'}</span></div>
                    {teacher.additional_qualifications && (
                      <div><span className="text-muted-foreground">Additional:</span> <span className="font-medium ml-2">{teacher.additional_qualifications}</span></div>
                    )}
                    {teacher.certifications && (
                      <div><span className="text-muted-foreground">Certifications:</span> <span className="font-medium ml-2">{teacher.certifications}</span></div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="documents" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CreditCard className="h-5 w-5" /> Documents & Bank Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><span className="text-muted-foreground">Aadhar Number:</span> <span className="font-medium font-mono ml-2">{teacher.aadhar_number || '-'}</span></div>
                    <div><span className="text-muted-foreground">PAN Number:</span> <span className="font-medium font-mono ml-2">{teacher.pan_number || '-'}</span></div>
                  </div>
                  {teacher.bank_name && (
                    <div className="pt-4 border-t">
                      <h4 className="font-medium mb-2">Bank Details</h4>
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div><span className="text-muted-foreground">Bank:</span> <span className="font-medium ml-2">{teacher.bank_name}</span></div>
                        <div><span className="text-muted-foreground">Account:</span> <span className="font-medium font-mono ml-2">{teacher.bank_account_number}</span></div>
                        <div><span className="text-muted-foreground">IFSC:</span> <span className="font-medium font-mono ml-2">{teacher.bank_ifsc_code}</span></div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {permissions && (
        <TeacherEditDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          teacher={teacher}
          permissions={permissions}
          onSuccess={handleEditSuccess}
        />
      )}

      <DeleteTeacherDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        teacher={teacher}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}

export default function TeacherDetailPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="TEACHERS">
          <TeacherDetailContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
