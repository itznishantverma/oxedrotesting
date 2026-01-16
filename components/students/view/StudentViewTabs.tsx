'use client';

import {
  User,
  Phone,
  MapPin,
  AlertCircle,
  Heart,
  Users,
  GraduationCap,
  FileText,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { FieldDisplay, FieldGroup } from './FieldDisplay';

interface StudentViewTabsProps {
  student: any;
  allowedFields: string[];
  parents?: any[];
}

export function StudentViewTabs({
  student,
  allowedFields,
  parents = [],
}: StudentViewTabsProps) {
  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8 mb-6">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="personal">Personal</TabsTrigger>
        <TabsTrigger value="contact">Contact</TabsTrigger>
        <TabsTrigger value="address">Address</TabsTrigger>
        <TabsTrigger value="guardians">Parents</TabsTrigger>
        <TabsTrigger value="enrollment">Enrollment</TabsTrigger>
        <TabsTrigger value="medical">Medical</TabsTrigger>
        <TabsTrigger value="documents">Documents</TabsTrigger>
      </TabsList>

      <TabsContent value="overview">
        <OverviewTab student={student} allowedFields={allowedFields} parents={parents} />
      </TabsContent>

      <TabsContent value="personal">
        <PersonalTab student={student} allowedFields={allowedFields} />
      </TabsContent>

      <TabsContent value="contact">
        <ContactTab student={student} allowedFields={allowedFields} />
      </TabsContent>

      <TabsContent value="address">
        <AddressTab student={student} allowedFields={allowedFields} />
      </TabsContent>

      <TabsContent value="guardians">
        <GuardiansTab parents={parents} allowedFields={allowedFields} />
      </TabsContent>

      <TabsContent value="enrollment">
        <EnrollmentTab student={student} allowedFields={allowedFields} />
      </TabsContent>

      <TabsContent value="medical">
        <MedicalTab student={student} allowedFields={allowedFields} />
      </TabsContent>

      <TabsContent value="documents">
        <DocumentsTab student={student} allowedFields={allowedFields} />
      </TabsContent>
    </Tabs>
  );
}

function OverviewTab({
  student,
  allowedFields,
  parents,
}: {
  student: any;
  allowedFields: string[];
  parents: any[];
}) {
  const primaryParent = parents.find((p) => p.is_primary_contact)?.parent;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardContent className="pt-6">
          <FieldGroup title="Basic Information" icon={<User className="h-4 w-4 text-slate-500" />}>
            <FieldDisplay
              label="Admission Number"
              value={student.admission_number}
              fieldName="admission_number"
              allowedFields={allowedFields}
            />
            <FieldDisplay
              label="Date of Birth"
              value={student.date_of_birth}
              fieldName="date_of_birth"
              allowedFields={allowedFields}
              type="date"
            />
            <FieldDisplay
              label="Gender"
              value={student.gender}
              fieldName="gender"
              allowedFields={allowedFields}
              type="badge"
            />
            <FieldDisplay
              label="Blood Group"
              value={student.blood_group}
              fieldName="blood_group"
              allowedFields={allowedFields}
              type="badge"
            />
            <FieldDisplay
              label="Category"
              value={student.category}
              fieldName="category"
              allowedFields={allowedFields}
              type="badge"
            />
            <FieldDisplay
              label="Nationality"
              value={student.nationality}
              fieldName="nationality"
              allowedFields={allowedFields}
            />
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <FieldGroup title="Contact Information" icon={<Phone className="h-4 w-4 text-slate-500" />}>
            <FieldDisplay
              label="Phone"
              value={student.phone}
              fieldName="phone"
              allowedFields={allowedFields}
              type="phone"
            />
            <FieldDisplay
              label="Email"
              value={student.email}
              fieldName="email"
              allowedFields={allowedFields}
              type="email"
            />
            <FieldDisplay
              label="City"
              value={student.city}
              fieldName="city"
              allowedFields={allowedFields}
            />
            <FieldDisplay
              label="State"
              value={student.state}
              fieldName="state"
              allowedFields={allowedFields}
            />
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <FieldGroup title="Current Enrollment" icon={<GraduationCap className="h-4 w-4 text-slate-500" />}>
            {student.current_enrollment ? (
              <>
                <FieldDisplay
                  label="Class"
                  value={student.current_enrollment.class_name}
                  fieldName="current_enrollment"
                  allowedFields={allowedFields}
                />
                <FieldDisplay
                  label="Section"
                  value={student.current_enrollment.section_name}
                  fieldName="current_enrollment"
                  allowedFields={allowedFields}
                />
                <FieldDisplay
                  label="Roll Number"
                  value={student.current_enrollment.roll_number}
                  fieldName="roll_number"
                  allowedFields={allowedFields}
                />
                <FieldDisplay
                  label="Academic Year"
                  value={student.current_enrollment.academic_year_name}
                  fieldName="current_enrollment"
                  allowedFields={allowedFields}
                />
                <FieldDisplay
                  label="Status"
                  value={student.current_enrollment.status}
                  fieldName="current_enrollment"
                  allowedFields={allowedFields}
                  type="badge"
                />
              </>
            ) : (
              <p className="text-sm text-muted-foreground col-span-full">
                No active enrollment found
              </p>
            )}
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <FieldGroup title="Primary Contact" icon={<Users className="h-4 w-4 text-slate-500" />}>
            {primaryParent ? (
              <>
                <FieldDisplay
                  label="Name"
                  value={[primaryParent.first_name, primaryParent.middle_name, primaryParent.last_name]
                    .filter(Boolean)
                    .join(' ')}
                  fieldName="parents"
                  allowedFields={allowedFields}
                />
                <FieldDisplay
                  label="Phone"
                  value={primaryParent.phone_primary}
                  fieldName="parents"
                  allowedFields={allowedFields}
                  type="phone"
                />
                <FieldDisplay
                  label="Email"
                  value={primaryParent.personal_email}
                  fieldName="parents"
                  allowedFields={allowedFields}
                  type="email"
                />
                <FieldDisplay
                  label="Occupation"
                  value={primaryParent.occupation}
                  fieldName="parents"
                  allowedFields={allowedFields}
                />
              </>
            ) : (
              <p className="text-sm text-muted-foreground col-span-full">
                No primary contact found
              </p>
            )}
          </FieldGroup>
        </CardContent>
      </Card>
    </div>
  );
}

function PersonalTab({ student, allowedFields }: { student: any; allowedFields: string[] }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup title="Personal Details" icon={<User className="h-4 w-4 text-slate-500" />}>
          <FieldDisplay
            label="Full Name"
            value={[student.first_name, student.middle_name, student.last_name]
              .filter(Boolean)
              .join(' ')}
            fieldName="first_name"
            allowedFields={allowedFields}
          />
          <FieldDisplay
            label="Date of Birth"
            value={student.date_of_birth}
            fieldName="date_of_birth"
            allowedFields={allowedFields}
            type="date"
          />
          <FieldDisplay
            label="Gender"
            value={student.gender}
            fieldName="gender"
            allowedFields={allowedFields}
            type="badge"
          />
          <FieldDisplay
            label="Blood Group"
            value={student.blood_group}
            fieldName="blood_group"
            allowedFields={allowedFields}
            type="badge"
          />
          <FieldDisplay
            label="Category"
            value={student.category}
            fieldName="category"
            allowedFields={allowedFields}
            type="badge"
          />
          <FieldDisplay
            label="Religion"
            value={student.religion}
            fieldName="religion"
            allowedFields={allowedFields}
          />
          <FieldDisplay
            label="Nationality"
            value={student.nationality}
            fieldName="nationality"
            allowedFields={allowedFields}
          />
          <FieldDisplay
            label="Aadhar Number"
            value={student.aadhar_number}
            fieldName="aadhar_number"
            allowedFields={allowedFields}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function ContactTab({ student, allowedFields }: { student: any; allowedFields: string[] }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <FieldGroup title="Contact Details" icon={<Phone className="h-4 w-4 text-slate-500" />}>
            <FieldDisplay
              label="Phone"
              value={student.phone}
              fieldName="phone"
              allowedFields={allowedFields}
              type="phone"
            />
            <FieldDisplay
              label="Email"
              value={student.email}
              fieldName="email"
              allowedFields={allowedFields}
              type="email"
            />
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <FieldGroup title="Emergency Contact" icon={<AlertCircle className="h-4 w-4 text-red-500" />}>
            <FieldDisplay
              label="Contact Name"
              value={student.emergency_contact_name}
              fieldName="emergency_contact_name"
              allowedFields={allowedFields}
            />
            <FieldDisplay
              label="Contact Phone"
              value={student.emergency_contact_phone}
              fieldName="emergency_contact_phone"
              allowedFields={allowedFields}
              type="phone"
            />
            <FieldDisplay
              label="Relation"
              value={student.emergency_contact_relation}
              fieldName="emergency_contact_relation"
              allowedFields={allowedFields}
            />
          </FieldGroup>
        </CardContent>
      </Card>
    </div>
  );
}

function AddressTab({ student, allowedFields }: { student: any; allowedFields: string[] }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup title="Residential Address" icon={<MapPin className="h-4 w-4 text-slate-500" />}>
          <FieldDisplay
            label="Address Line 1"
            value={student.address_line1}
            fieldName="address_line1"
            allowedFields={allowedFields}
            className="col-span-full"
          />
          <FieldDisplay
            label="Address Line 2"
            value={student.address_line2}
            fieldName="address_line2"
            allowedFields={allowedFields}
            className="col-span-full"
          />
          <FieldDisplay
            label="City"
            value={student.city}
            fieldName="city"
            allowedFields={allowedFields}
          />
          <FieldDisplay
            label="State"
            value={student.state}
            fieldName="state"
            allowedFields={allowedFields}
          />
          <FieldDisplay
            label="Country"
            value={student.country}
            fieldName="country"
            allowedFields={allowedFields}
          />
          <FieldDisplay
            label="Pincode"
            value={student.pincode}
            fieldName="pincode"
            allowedFields={allowedFields}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function GuardiansTab({ parents, allowedFields }: { parents: any[]; allowedFields: string[] }) {
  const hasParentsAccess =
    allowedFields.includes('*') ||
    allowedFields.includes('parents') ||
    allowedFields.includes('student_parents');

  if (!hasParentsAccess) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-5 w-5" />
            <span>You do not have permission to view parent/guardian information.</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!parents || parents.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No parents/guardians linked to this student</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {parents.map((sp) => {
        const parent = sp.parent;
        if (!parent) return null;

        return (
          <Card key={sp.id} className={sp.is_primary_contact ? 'ring-2 ring-blue-500' : ''}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-lg">
                    {[parent.first_name, parent.middle_name, parent.last_name]
                      .filter(Boolean)
                      .join(' ')}
                  </h3>
                  <p className="text-sm text-muted-foreground capitalize">
                    {sp.relationship}
                  </p>
                </div>
                {sp.is_primary_contact && (
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                    Primary Contact
                  </span>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Phone</dt>
                  <dd>
                    {parent.phone_primary ? (
                      <a href={`tel:${parent.phone_primary}`} className="text-blue-600 hover:underline">
                        {parent.phone_primary}
                      </a>
                    ) : (
                      '-'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Alternate Phone</dt>
                  <dd>
                    {parent.phone_alternate ? (
                      <a href={`tel:${parent.phone_alternate}`} className="text-blue-600 hover:underline">
                        {parent.phone_alternate}
                      </a>
                    ) : (
                      '-'
                    )}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd>
                    {parent.personal_email ? (
                      <a href={`mailto:${parent.personal_email}`} className="text-blue-600 hover:underline">
                        {parent.personal_email}
                      </a>
                    ) : (
                      '-'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Occupation</dt>
                  <dd>{parent.occupation || '-'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Education</dt>
                  <dd>{parent.education || '-'}</dd>
                </div>
                {parent.income_bracket && (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Income Bracket</dt>
                    <dd>{parent.income_bracket}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function EnrollmentTab({ student, allowedFields }: { student: any; allowedFields: string[] }) {
  const hasEnrollmentAccess =
    allowedFields.includes('*') ||
    allowedFields.includes('enrollments') ||
    allowedFields.includes('current_enrollment');

  if (!hasEnrollmentAccess) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-muted-foreground">
            <GraduationCap className="h-5 w-5" />
            <span>You do not have permission to view enrollment information.</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const enrollments = student.enrollments || [];

  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup title="Enrollment History" icon={<GraduationCap className="h-4 w-4 text-slate-500" />}>
          {enrollments.length > 0 ? (
            <div className="col-span-full">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Academic Year</th>
                    <th className="text-left py-2 font-medium">Class</th>
                    <th className="text-left py-2 font-medium">Section</th>
                    <th className="text-left py-2 font-medium">Roll Number</th>
                    <th className="text-left py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enrollments.map((enrollment: any) => (
                    <tr key={enrollment.id} className="border-b last:border-0">
                      <td className="py-2">{enrollment.academic_years?.year_name || '-'}</td>
                      <td className="py-2">
                        {enrollment.academic_sections?.academic_classes?.class_name || '-'}
                      </td>
                      <td className="py-2">{enrollment.academic_sections?.section_name || '-'}</td>
                      <td className="py-2">{enrollment.roll_number || '-'}</td>
                      <td className="py-2">
                        <span className="capitalize">{enrollment.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground col-span-full">No enrollment records found</p>
          )}
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function MedicalTab({ student, allowedFields }: { student: any; allowedFields: string[] }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup title="Medical Information" icon={<Heart className="h-4 w-4 text-red-500" />}>
          <FieldDisplay
            label="Medical Conditions"
            value={student.medical_conditions}
            fieldName="medical_conditions"
            allowedFields={allowedFields}
            className="col-span-full"
            emptyText="No medical conditions reported"
          />
          <FieldDisplay
            label="Allergies"
            value={student.allergies}
            fieldName="allergies"
            allowedFields={allowedFields}
            className="col-span-full"
            emptyText="No allergies reported"
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function DocumentsTab({ student, allowedFields }: { student: any; allowedFields: string[] }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup title="Transfer & Documents" icon={<FileText className="h-4 w-4 text-slate-500" />}>
          <FieldDisplay
            label="Previous School"
            value={student.previous_school}
            fieldName="previous_school"
            allowedFields={allowedFields}
            className="col-span-full"
          />
          <FieldDisplay
            label="TC Number"
            value={student.tc_number}
            fieldName="tc_number"
            allowedFields={allowedFields}
          />
          <FieldDisplay
            label="TC Date"
            value={student.tc_date}
            fieldName="tc_date"
            allowedFields={allowedFields}
            type="date"
          />
          <FieldDisplay
            label="Notes"
            value={student.notes}
            fieldName="notes"
            allowedFields={allowedFields}
            className="col-span-full"
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
