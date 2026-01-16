export interface ParentAccountData {
  use_existing?: boolean;
  existing_parent_id?: string;
  relationship: 'father' | 'mother' | 'guardian' | 'other';
  is_primary?: boolean;
  create_account?: boolean;
  email?: string;
  password?: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  gender?: string;
  date_of_birth?: string;
  occupation?: string;
  education?: string;
  income_bracket?: string;
  aadhar_number?: string;
  photo_url?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  office_address_line1?: string;
  office_address_line2?: string;
  office_city?: string;
  office_state?: string;
  office_country?: string;
  office_pincode?: string;
  personal_email?: string;
  office_email?: string;
  phone_primary?: string;
  phone_alternate?: string;
  whatsapp_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
}

export interface EnrollmentData {
  academic_year_id: string;
  academic_section_id: string;
  roll_number?: number;
  enrollment_date?: string;
  status?: string;
}

export interface StudentCreationData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  email: string;
  password?: string;
  date_of_birth: string;
  gender?: 'male' | 'female' | 'other';
  blood_group?: 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';
  category?: 'general' | 'obc' | 'sc' | 'st' | 'other';
  nationality?: string;
  religion?: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country?: string;
  pincode: string;
  phone?: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relation: string;
  photo_url?: string;
  previous_school?: string;
  previous_class?: string;
  transfer_certificate_number?: string;
  aadhar_number?: string;
  birth_certificate_number?: string;
  medical_conditions?: string;
  allergies?: string;
  special_needs?: string;
  create_parents?: boolean;
  parents?: ParentAccountData[];
  enrollment?: EnrollmentData;
}

export interface GeneratedCredentials {
  account_type: 'student' | 'parent';
  name: string;
  email: string;
  password: string;
  unique_id: string;
  admission_number?: string;
  enrollment_number?: string;
  class_name?: string;
  section_name?: string;
  roll_number?: number;
  relation_to_student?: string;
  created_at: string;
}

export interface StudentCreationResponse {
  success: boolean;
  student: {
    id: string;
    user_id: string;
    unique_id: string;
    admission_number: string;
    first_name: string;
    middle_name?: string;
    last_name: string;
    email: string;
  };
  enrollment?: {
    id: string;
    enrollment_number: string;
    class_name: string;
    section_name: string;
    roll_number?: number;
  };
  parents?: Array<{
    id: string;
    user_id: string;
    unique_id: string;
    guardian_type: string;
    name: string;
    email: string;
    relation?: string;
  }>;
  credentials: GeneratedCredentials[];
  error?: string;
}

export interface BulkStudentCreationData extends StudentCreationData {
  row_number?: number;
}

export interface BulkCreationResult {
  success: boolean;
  row_number?: number;
  admission_number?: string;
  email?: string;
  student_name?: string;
  credentials?: GeneratedCredentials[];
  error?: string;
}

export interface BulkCreationResponse {
  success: boolean;
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
  results: BulkCreationResult[];
  all_credentials: GeneratedCredentials[];
  error?: string;
}

export interface ExportFormat {
  format: 'pdf' | 'excel' | 'csv';
  credentials: GeneratedCredentials[];
  filename?: string;
}

export interface IDPreview {
  next_student_unique_id: string;
  next_parent_unique_id: string;
  next_admission_number: string;
  next_enrollment_number: string;
}

export interface IDSuggestions {
  next_student_unique_id: string;
  next_parent_unique_id: string;
  next_admission_number: string;
  next_enrollment_number: string;
  suggested_student_email: string;
  suggested_parent_email: string;
}

export interface RollNumberInfo {
  suggested_roll_number: number;
  used_roll_numbers: number[];
  available_roll_numbers: number[];
  total_students_in_section: number;
}

export interface CSVTemplateColumn {
  key: string;
  label: string;
  required: boolean;
  description: string;
  example: string;
}

export const STUDENT_CSV_TEMPLATE_COLUMNS: CSVTemplateColumn[] = [
  { key: 'email', label: 'Email', required: false, description: 'Leave empty for auto-generation', example: '' },
  { key: 'password', label: 'Password', required: false, description: 'Leave empty for auto-generation', example: '' },
  { key: 'first_name', label: 'First Name *', required: true, description: 'Student first name', example: 'John' },
  { key: 'middle_name', label: 'Middle Name', required: false, description: 'Student middle name', example: 'M' },
  { key: 'last_name', label: 'Last Name *', required: true, description: 'Student last name', example: 'Doe' },
  { key: 'date_of_birth', label: 'Date of Birth *', required: true, description: 'Format: YYYY-MM-DD', example: '2010-01-15' },
  { key: 'gender', label: 'Gender', required: false, description: 'male, female, or other', example: 'male' },
  { key: 'blood_group', label: 'Blood Group', required: false, description: 'A+, A-, B+, B-, O+, O-, AB+, AB-', example: 'O+' },
  { key: 'category', label: 'Category', required: false, description: 'general, obc, sc, st, other', example: 'general' },
  { key: 'address_line1', label: 'Address Line 1 *', required: true, description: 'Street address', example: '123 Main Street' },
  { key: 'address_line2', label: 'Address Line 2', required: false, description: 'Apartment, suite, etc.', example: 'Apt 4B' },
  { key: 'city', label: 'City *', required: true, description: 'City name', example: 'Mumbai' },
  { key: 'state', label: 'State *', required: true, description: 'State/Province', example: 'Maharashtra' },
  { key: 'pincode', label: 'Pincode *', required: true, description: 'Postal code', example: '400001' },
  { key: 'phone', label: 'Phone', required: false, description: 'Contact number', example: '9876543210' },
  { key: 'emergency_contact_name', label: 'Emergency Contact Name *', required: true, description: 'Name of emergency contact', example: 'Jane Doe' },
  { key: 'emergency_contact_phone', label: 'Emergency Contact Phone *', required: true, description: 'Emergency contact number', example: '9876543211' },
  { key: 'emergency_contact_relation', label: 'Emergency Contact Relation *', required: true, description: 'Relationship to student', example: 'Mother' },
  { key: 'academic_year_id', label: 'Academic Year ID', required: false, description: 'UUID of academic year for enrollment', example: '' },
  { key: 'academic_section_id', label: 'Section ID', required: false, description: 'UUID of section for enrollment', example: '' },
  { key: 'roll_number', label: 'Roll Number', required: false, description: 'Roll number in section', example: '1' },
  { key: 'create_parents', label: 'Create Parent Accounts', required: false, description: 'yes or no', example: 'yes' },
  { key: 'parent_father_first_name', label: 'Father First Name', required: false, description: 'Father first name', example: 'Michael' },
  { key: 'parent_father_last_name', label: 'Father Last Name', required: false, description: 'Father last name', example: 'Doe' },
  { key: 'parent_father_email', label: 'Father Email', required: false, description: 'Auto-generated if empty', example: 'michael.doe@example.com' },
  { key: 'parent_father_password', label: 'Father Password', required: false, description: 'Auto-generated if empty', example: '' },
  { key: 'parent_father_phone', label: 'Father Phone', required: false, description: 'Father phone number', example: '9876543212' },
  { key: 'parent_mother_first_name', label: 'Mother First Name', required: false, description: 'Mother first name', example: 'Jane' },
  { key: 'parent_mother_last_name', label: 'Mother Last Name', required: false, description: 'Mother last name', example: 'Doe' },
  { key: 'parent_mother_email', label: 'Mother Email', required: false, description: 'Auto-generated if empty', example: 'jane.doe@example.com' },
  { key: 'parent_mother_password', label: 'Mother Password', required: false, description: 'Auto-generated if empty', example: '' },
  { key: 'parent_mother_phone', label: 'Mother Phone', required: false, description: 'Mother phone number', example: '9876543213' },
];

export const ROLE_CODES = {
  STUDENT: 'ST',
  PARENT: 'PR',
  TEACHER: 'TC',
  ADMIN: 'AD',
  STAFF: 'SF',
} as const;

export type RoleCode = typeof ROLE_CODES[keyof typeof ROLE_CODES];
