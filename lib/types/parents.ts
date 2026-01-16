export type IncomeBracket =
  | 'Below 2 Lakhs'
  | '2-5 Lakhs'
  | '5-10 Lakhs'
  | '10-25 Lakhs'
  | 'Above 25 Lakhs';

export type ParentRelationship = 'father' | 'mother' | 'guardian' | 'other';

export interface Parent {
  id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  occupation?: string | null;
  education?: string | null;
  income_bracket?: IncomeBracket | null;
  aadhar_number?: string | null;
  photo_url?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  office_address_line1?: string | null;
  office_address_line2?: string | null;
  office_city?: string | null;
  office_state?: string | null;
  office_country?: string | null;
  office_pincode?: string | null;
  personal_email?: string | null;
  office_email?: string | null;
  phone_primary?: string | null;
  phone_alternate?: string | null;
  whatsapp_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relation?: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
}

export interface StudentParent {
  id: string;
  student_id: string;
  parent_id: string;
  relationship: ParentRelationship;
  is_primary_contact: boolean;
  created_at: string;
  updated_at: string;
}

export interface ParentWithUser extends Parent {
  user: {
    unique_id: string;
    role: string;
    status: string;
  } | null;
}

export interface ParentWithStudents extends Parent {
  students: Array<{
    student_id: string;
    student_name: string;
    relationship: ParentRelationship;
    is_primary: boolean;
  }>;
}

export interface ParentSearchResult extends ParentWithUser {
  linked_students_count: number;
}

export interface CreateParentInput {
  first_name: string;
  last_name: string;
  middle_name?: string;
  gender?: string;
  date_of_birth?: string;
  occupation?: string;
  education?: string;
  income_bracket?: IncomeBracket;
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
  create_account?: boolean;
}

export interface UpdateParentInput extends Partial<Omit<CreateParentInput, 'create_account'>> {
  id: string;
}

export interface CreateParentAccountRequest {
  parent_id: string;
}

export interface CreateParentAccountResponse {
  success: boolean;
  parent_id: string;
  user_id: string;
  unique_id: string;
  password: string;
  message?: string;
}

export interface LinkParentToStudentInput {
  student_id: string;
  parent_id: string;
  relationship: ParentRelationship;
  is_primary_contact?: boolean;
}

export interface ParentFormData {
  use_existing: boolean;
  existing_parent_id?: string;
  create_account?: boolean;
  relationship: ParentRelationship;
  is_primary: boolean;
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  gender?: string;
  date_of_birth?: string;
  occupation?: string;
  education?: string;
  income_bracket?: IncomeBracket;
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
