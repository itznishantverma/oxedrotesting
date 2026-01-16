import { Database } from '../supabase';

export type AcademicYear = Database['public']['Tables']['academic_years']['Row'];
export type AcademicYearInsert = Database['public']['Tables']['academic_years']['Insert'];
export type AcademicYearUpdate = Database['public']['Tables']['academic_years']['Update'];

export type AcademicClass = Database['public']['Tables']['academic_classes']['Row'];
export type AcademicClassInsert = Database['public']['Tables']['academic_classes']['Insert'];
export type AcademicClassUpdate = Database['public']['Tables']['academic_classes']['Update'];

export type AcademicSection = Database['public']['Tables']['academic_sections']['Row'];
export type AcademicSectionInsert = Database['public']['Tables']['academic_sections']['Insert'];
export type AcademicSectionUpdate = Database['public']['Tables']['academic_sections']['Update'];

export type Student = Database['public']['Tables']['students']['Row'];
export type StudentInsert = Database['public']['Tables']['students']['Insert'];
export type StudentUpdate = Database['public']['Tables']['students']['Update'];

export type Enrollment = Database['public']['Tables']['enrollments']['Row'];
export type EnrollmentInsert = Database['public']['Tables']['enrollments']['Insert'];
export type EnrollmentUpdate = Database['public']['Tables']['enrollments']['Update'];

export interface StudentGuardian {
  id: string;
  student_id: string;
  user_id?: string | null;
  guardian_type: GuardianType;
  name: string;
  phone?: string | null;
  email?: string | null;
  occupation?: string | null;
  relation?: string | null;
  address_same_as_student?: boolean;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  is_primary_contact?: boolean;
  is_emergency_contact?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type StudentGuardianInsert = Omit<StudentGuardian, 'id' | 'created_at' | 'updated_at'>;
export type StudentGuardianUpdate = Partial<StudentGuardianInsert>;

export type Gender = 'male' | 'female' | 'other';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';
export type Category = 'general' | 'obc' | 'sc' | 'st' | 'other';
export type GuardianType = 'father' | 'mother' | 'guardian' | 'legal_guardian' | 'other';

export type EnrollmentStatus =
  | 'active'
  | 'passed'
  | 'failed'
  | 'repeat'
  | 'transferred_out'
  | 'withdrawn'
  | 'suspended'
  | 'graduated';

export type PromotionStatus = 'pending' | 'promoted' | 'detained';

export interface SectionWithClass extends AcademicSection {
  academic_classes: AcademicClass;
}

export interface EnrollmentWithDetails extends Enrollment {
  students: Student;
  academic_years: AcademicYear;
  academic_sections: SectionWithClass;
}

export interface StudentWithUser {
  id: string;
  admission_number: string;
  roll_number?: string | null;
  date_of_birth: string;
  gender?: Gender | null;
  blood_group?: BloodGroup | null;
  category?: Category | null;
  nationality?: string | null;
  religion?: string | null;
  aadhar_number?: string | null;
  phone?: string | null;
  email?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relation?: string | null;
  medical_conditions?: string | null;
  allergies?: string | null;
  previous_school?: string | null;
  tc_number?: string | null;
  tc_date?: string | null;
  notes?: string | null;
  photo_url?: string | null;
  user_id?: string | null;
  created_at?: string;
  updated_at?: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  user_email?: string;
}

export interface StudentWithCurrentEnrollment extends StudentWithUser {
  current_enrollment?: {
    id: string;
    academic_year_name: string;
    class_name: string;
    section_name: string;
    roll_number: number | null;
    status: EnrollmentStatus;
  };
}

export interface StudentFullProfile {
  id: string;
  admission_number: string;
  roll_number?: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  date_of_birth: string;
  gender?: Gender;
  blood_group?: BloodGroup;
  category?: Category;
  nationality?: string;
  religion?: string;
  aadhar_number?: string;
  phone?: string;
  email?: string;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
  };
  emergency_contact?: {
    name?: string;
    phone?: string;
    relation?: string;
  };
  medical?: {
    conditions?: string;
    allergies?: string;
  };
  guardians?: StudentGuardian[];
  enrollments?: any[];
}

export interface SectionCapacity {
  current_count: number;
  max_capacity: number;
  available_seats: number;
  is_available: boolean;
}

export const GUARDIAN_TYPE_OPTIONS: { value: GuardianType; label: string }[] = [
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'legal_guardian', label: 'Legal Guardian' },
  { value: 'other', label: 'Other' },
];

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export const BLOOD_GROUP_OPTIONS: { value: BloodGroup; label: string }[] = [
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B-' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O-' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB-' },
];

export const CATEGORY_OPTIONS: { value: Category; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'obc', label: 'OBC' },
  { value: 'sc', label: 'SC' },
  { value: 'st', label: 'ST' },
  { value: 'other', label: 'Other' },
];

export const ENROLLMENT_STATUS_OPTIONS: { value: EnrollmentStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'passed', label: 'Passed' },
  { value: 'failed', label: 'Failed' },
  { value: 'repeat', label: 'Repeat' },
  { value: 'transferred_out', label: 'Transferred Out' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'graduated', label: 'Graduated' },
];

export const PROMOTION_STATUS_OPTIONS: { value: PromotionStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'promoted', label: 'Promoted' },
  { value: 'detained', label: 'Detained' },
];

export const getStatusBadgeColor = (status: EnrollmentStatus): string => {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'passed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'failed':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'repeat':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'transferred_out':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'withdrawn':
      return 'bg-gray-100 text-gray-800 border-gray-200';
    case 'suspended':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'graduated':
      return 'bg-teal-100 text-teal-800 border-teal-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};
