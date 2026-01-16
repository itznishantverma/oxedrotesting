export type EmploymentStatus = 'active' | 'on_leave' | 'resigned' | 'terminated' | 'retired';
export type SubjectType = 'core' | 'elective' | 'optional' | 'co_curricular' | 'language';
export type Gender = 'male' | 'female' | 'other';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';

export interface EmploymentType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Subject {
  id: string;
  subject_code: string;
  subject_name: string;
  subject_type: SubjectType;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Teacher {
  id: string;
  employee_id: string;
  user_id: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  blood_group: BloodGroup | null;
  nationality: string | null;
  religion: string | null;
  marital_status: string | null;
  photo_url: string | null;
  employment_type_id: string;
  joining_date: string;
  confirmation_date: string | null;
  resignation_date: string | null;
  employment_status: EmploymentStatus;
  designation: string;
  department: string | null;
  personal_email: string | null;
  office_email: string | null;
  phone_primary: string;
  phone_alternate: string | null;
  whatsapp_number: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  pincode: string | null;
  address_same_as_permanent: boolean;
  permanent_address_line1: string | null;
  permanent_address_line2: string | null;
  permanent_city: string | null;
  permanent_state: string | null;
  permanent_country: string | null;
  permanent_pincode: string | null;
  aadhar_number: string | null;
  pan_number: string | null;
  highest_qualification: string | null;
  specialization: string | null;
  additional_qualifications: string | null;
  certifications: string | null;
  previous_school_name: string | null;
  previous_designation: string | null;
  previous_experience_years: number | null;
  total_experience_years: number | null;
  joining_from_transfer: boolean;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_ifsc_code: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relation: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeacherWithDetails extends Teacher {
  employment_types?: EmploymentType;
  users?: {
    unique_id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    status: string;
  } | null;
  class_teacher_count?: number;
  subject_teacher_count?: number;
}

export interface ClassTeacher {
  id: string;
  teacher_id: string;
  section_id: string;
  academic_year_id: string;
  is_primary: boolean;
  assigned_date: string;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassTeacherWithDetails extends ClassTeacher {
  teachers?: TeacherWithDetails;
  academic_sections?: {
    id: string;
    section_name: string;
    academic_classes?: {
      id: string;
      class_name: string;
    };
  };
  academic_years?: {
    id: string;
    year_name: string;
  };
}

export interface SubjectTeacher {
  id: string;
  teacher_id: string;
  subject_id: string;
  section_id: string;
  academic_year_id: string;
  periods_per_week: number | null;
  is_active: boolean;
  assigned_date: string;
  created_at: string;
  updated_at: string;
}

export interface SubjectTeacherWithDetails extends SubjectTeacher {
  teachers?: TeacherWithDetails;
  subjects?: Subject;
  academic_sections?: {
    id: string;
    section_name: string;
    academic_classes?: {
      id: string;
      class_name: string;
    };
  };
  academic_years?: {
    id: string;
    year_name: string;
  };
}

export interface TeacherCreationData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  blood_group?: BloodGroup;
  nationality?: string;
  religion?: string;
  marital_status?: string;
  photo_url?: string;
  employment_type_id: string;
  joining_date: string;
  designation: string;
  department?: string;
  personal_email?: string;
  office_email?: string;
  phone_primary: string;
  phone_alternate?: string;
  whatsapp_number?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  address_same_as_permanent?: boolean;
  permanent_address_line1?: string;
  permanent_address_line2?: string;
  permanent_city?: string;
  permanent_state?: string;
  permanent_country?: string;
  permanent_pincode?: string;
  aadhar_number?: string;
  pan_number?: string;
  highest_qualification?: string;
  specialization?: string;
  additional_qualifications?: string;
  certifications?: string;
  previous_school_name?: string;
  previous_designation?: string;
  previous_experience_years?: number;
  total_experience_years?: number;
  joining_from_transfer?: boolean;
  bank_name?: string;
  bank_account_number?: string;
  bank_ifsc_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
  create_account?: boolean;
  email?: string;
  password?: string;
}

export interface TeacherCredentials {
  account_type: 'teacher';
  name: string;
  email: string;
  password: string;
  unique_id: string;
  employee_id: string;
  created_at: string;
}

export interface TeacherSuggestions {
  next_employee_id: string;
}

export const EMPLOYMENT_STATUS_OPTIONS: { value: EmploymentStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'resigned', label: 'Resigned' },
  { value: 'terminated', label: 'Terminated' },
  { value: 'retired', label: 'Retired' },
];

export const SUBJECT_TYPE_OPTIONS: { value: SubjectType; label: string }[] = [
  { value: 'core', label: 'Core' },
  { value: 'elective', label: 'Elective' },
  { value: 'optional', label: 'Optional' },
  { value: 'co_curricular', label: 'Co-Curricular' },
  { value: 'language', label: 'Language' },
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

export const DESIGNATION_OPTIONS: { value: string; label: string }[] = [
  { value: 'Principal', label: 'Principal' },
  { value: 'Vice Principal', label: 'Vice Principal' },
  { value: 'Head of Department', label: 'Head of Department' },
  { value: 'Senior Teacher', label: 'Senior Teacher' },
  { value: 'Teacher', label: 'Teacher' },
  { value: 'Junior Teacher', label: 'Junior Teacher' },
  { value: 'Assistant Teacher', label: 'Assistant Teacher' },
  { value: 'Trainee Teacher', label: 'Trainee Teacher' },
  { value: 'Lab Assistant', label: 'Lab Assistant' },
  { value: 'Sports Coach', label: 'Sports Coach' },
  { value: 'Music Teacher', label: 'Music Teacher' },
  { value: 'Art Teacher', label: 'Art Teacher' },
  { value: 'Counselor', label: 'Counselor' },
  { value: 'Librarian', label: 'Librarian' },
];

export const MARITAL_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' },
];

export const getEmploymentStatusBadgeColor = (status: EmploymentStatus): string => {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'on_leave':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'resigned':
      return 'bg-gray-100 text-gray-800 border-gray-200';
    case 'terminated':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'retired':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

export const getSubjectTypeBadgeColor = (type: SubjectType): string => {
  switch (type) {
    case 'core':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'elective':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'optional':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'co_curricular':
      return 'bg-cyan-100 text-cyan-800 border-cyan-200';
    case 'language':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

export const getTeacherFullName = (teacher: { first_name: string; middle_name?: string | null; last_name: string }): string => {
  return [teacher.first_name, teacher.middle_name, teacher.last_name]
    .filter(Boolean)
    .join(' ');
};

export const getTeacherInitials = (teacher: { first_name: string; last_name: string }): string => {
  return `${teacher.first_name?.[0] || ''}${teacher.last_name?.[0] || ''}`.toUpperCase() || 'TC';
};
