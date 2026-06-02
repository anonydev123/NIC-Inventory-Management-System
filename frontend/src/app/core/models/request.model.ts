export interface ItemRequest { 
  id?: number; 
  application_id?: string;
  requester?: number;
  requester_name?: string;
  department_name?: string;
  reason?: string;
  hod_remarks: string;
  clerk_remarks: string;
  serial_numbers: string;
  is_damaged: boolean;
  status: string; 
  clerk_status?: string;
  hod_status?: string;
  item_name?: string;
  quantity?: number;
  total_quantity?: number;
  available_quantity?: number;
  created_at?: string;
  updated_at?: string;
  items?: RequestItem[];
} 

export interface RequestItem {
  id?: number;
  request?: number;
  inventory_item: number | null;
  item_name?: string;
  item_brand?: string;
  item_unit?: string;
  custom_item_name?: string;
  available_stock?: number | string;
  duplicate_warning?: string;
  quantity_requested: number;
  quantity_approved?: number | null;
}

export interface ApprovalLog {
  id: number;
  request: number;
  approver: number;
  approver_role: string;
  action: 'APPROVED' | 'REJECTED' | 'FORWARDED';
  comments: string;
  previous_status: string;
  new_status: string;
  timestamp: string;
}
