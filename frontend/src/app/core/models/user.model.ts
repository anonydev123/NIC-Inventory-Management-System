export interface Department {
  id: number;
  name: string;
  code: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  role: string;
  employee_id: string;
  employee_number: string;
  department_obj?: Department;
  department_name?: string;
  department_code?: string;
  department: string; // Keep for compatibility
  phone_number: string;
  is_active: boolean;
  is_superuser?: boolean;
  created_at: string;
  updated_at: string;
}
