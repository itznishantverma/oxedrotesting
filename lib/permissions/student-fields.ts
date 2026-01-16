export const STUDENT_FIELD_GROUPS = {
  identifiers: {
    label: 'Identifiers',
    description: 'Essential identification fields (always visible)',
    fields: ['id', 'admission_number', 'first_name', 'middle_name', 'last_name', 'photo_url'],
  },
  personal: {
    label: 'Personal Information',
    description: 'Personal details and demographics',
    fields: [
      'date_of_birth',
      'gender',
      'blood_group',
      'category',
      'nationality',
      'religion',
      'aadhar_number',
    ],
  },
  contact: {
    label: 'Contact Information',
    description: 'Phone and email details',
    fields: ['phone', 'email'],
  },
  address: {
    label: 'Address Information',
    description: 'Residential address details',
    fields: [
      'address_line1',
      'address_line2',
      'city',
      'state',
      'country',
      'pincode',
    ],
  },
  emergency: {
    label: 'Emergency Contact',
    description: 'Emergency contact information',
    fields: [
      'emergency_contact_name',
      'emergency_contact_phone',
      'emergency_contact_relation',
    ],
  },
  medical: {
    label: 'Medical Information',
    description: 'Health and medical details',
    fields: ['medical_conditions', 'allergies'],
  },
  enrollment: {
    label: 'Enrollment Information',
    description: 'Academic enrollment details',
    fields: [
      'roll_number',
      'current_enrollment',
      'enrollments',
    ],
  },
  parents: {
    label: 'Parents/Guardians',
    description: 'Parent and guardian information',
    fields: ['parents', 'student_parents'],
  },
  documents: {
    label: 'Documents',
    description: 'Transfer certificates and other documents',
    fields: ['previous_school', 'previous_class', 'transfer_certificate_number', 'birth_certificate_number', 'special_needs'],
  },
  meta: {
    label: 'Metadata',
    description: 'System metadata',
    fields: ['created_at', 'updated_at', 'deleted_at', 'user_id', 'is_active'],
  },
} as const;

export const ALWAYS_VISIBLE_FIELDS = [
  'id',
  'admission_number',
  'first_name',
  'middle_name',
  'last_name',
  'photo_url',
];

export const STUDENT_FIELD_LABELS: Record<string, string> = {
  id: 'ID',
  admission_number: 'Admission Number',
  roll_number: 'Roll Number',
  first_name: 'First Name',
  middle_name: 'Middle Name',
  last_name: 'Last Name',
  date_of_birth: 'Date of Birth',
  gender: 'Gender',
  blood_group: 'Blood Group',
  category: 'Category',
  nationality: 'Nationality',
  religion: 'Religion',
  aadhar_number: 'Aadhar Number',
  phone: 'Phone',
  email: 'Email',
  address_line1: 'Address Line 1',
  address_line2: 'Address Line 2',
  city: 'City',
  state: 'State',
  country: 'Country',
  pincode: 'Pincode',
  emergency_contact_name: 'Emergency Contact Name',
  emergency_contact_phone: 'Emergency Contact Phone',
  emergency_contact_relation: 'Emergency Contact Relation',
  medical_conditions: 'Medical Conditions',
  allergies: 'Allergies',
  previous_school: 'Previous School',
  previous_class: 'Previous Class',
  transfer_certificate_number: 'Transfer Certificate Number',
  birth_certificate_number: 'Birth Certificate Number',
  special_needs: 'Special Needs',
  photo_url: 'Photo',
  user_id: 'User ID',
  is_active: 'Active Status',
  created_at: 'Created At',
  updated_at: 'Updated At',
  deleted_at: 'Deleted At',
  current_enrollment: 'Current Enrollment',
  enrollments: 'Enrollments',
  parents: 'Parents',
  student_parents: 'Student Parents',
};

export const ENROLLMENT_FIELD_LABELS: Record<string, string> = {
  id: 'ID',
  enrollment_number: 'Enrollment Number',
  roll_number: 'Roll Number',
  enrollment_date: 'Enrollment Date',
  status: 'Status',
  promotion_status: 'Promotion Status',
  fees_category: 'Fees Category',
  transport_required: 'Transport Required',
  hostel_required: 'Hostel Required',
  remarks: 'Remarks',
  academic_year_id: 'Academic Year',
  academic_section_id: 'Section',
};

export const PARENT_FIELD_LABELS: Record<string, string> = {
  id: 'ID',
  first_name: 'First Name',
  middle_name: 'Middle Name',
  last_name: 'Last Name',
  gender: 'Gender',
  date_of_birth: 'Date of Birth',
  phone_primary: 'Primary Phone',
  phone_alternate: 'Alternate Phone',
  whatsapp_number: 'WhatsApp Number',
  personal_email: 'Personal Email',
  office_email: 'Office Email',
  occupation: 'Occupation',
  education: 'Education',
  income_bracket: 'Income Bracket',
  aadhar_number: 'Aadhar Number',
  photo_url: 'Photo',
  address_line1: 'Address Line 1',
  address_line2: 'Address Line 2',
  city: 'City',
  state: 'State',
  country: 'Country',
  pincode: 'Pincode',
  office_address_line1: 'Office Address Line 1',
  office_address_line2: 'Office Address Line 2',
  office_city: 'Office City',
  office_state: 'Office State',
  office_country: 'Office Country',
  office_pincode: 'Office Pincode',
  emergency_contact_name: 'Emergency Contact Name',
  emergency_contact_phone: 'Emergency Contact Phone',
  emergency_contact_relation: 'Emergency Contact Relation',
  user_id: 'User ID',
  created_at: 'Created At',
  updated_at: 'Updated At',
};

export const PARENT_LIGHTWEIGHT_FIELDS = [
  'phone_primary',
  'phone_alternate',
  'personal_email',
  'office_email',
];

export const STUDENT_PARENT_FIELDS = [
  'relationship',
  'is_primary_contact',
];

export type StudentFieldGroup = keyof typeof STUDENT_FIELD_GROUPS;

export function getAllStudentFields(): string[] {
  const fields: string[] = [];
  for (const group of Object.values(STUDENT_FIELD_GROUPS)) {
    fields.push(...group.fields);
  }
  return [...new Set(fields)];
}

export function getFieldGroup(fieldName: string): StudentFieldGroup | null {
  for (const [groupKey, group] of Object.entries(STUDENT_FIELD_GROUPS)) {
    if ((group.fields as readonly string[]).includes(fieldName)) {
      return groupKey as StudentFieldGroup;
    }
  }
  return null;
}

export function getFieldLabel(fieldName: string): string {
  return STUDENT_FIELD_LABELS[fieldName] || fieldName;
}

export function getParentFieldLabel(fieldName: string): string {
  return PARENT_FIELD_LABELS[fieldName] || fieldName;
}

export function isAlwaysVisibleField(fieldName: string): boolean {
  return ALWAYS_VISIBLE_FIELDS.includes(fieldName);
}
