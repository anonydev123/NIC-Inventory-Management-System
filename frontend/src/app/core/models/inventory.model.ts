export interface InventoryCategory {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

export interface InventoryItem {
  id: number;
  item_name: string;
  category: number;
  category_name?: string;
  description: string;
  unit: string;
  status: string;
  total_quantity: number;
  available_quantity: number;
  minimum_stock_level: number;
  department_obj?: number;
  created_by?: number;
  created_at?: string;
  updated_at?: string;
}

export interface StockHistory {
  id: number;
  item: number;
  item_name?: string;
  action: string;
  quantity_changed: number;
  previous_stock: number;
  new_stock: number;
  performed_by: number;
  performed_by_name?: string;
  notes: string;
  timestamp: string;
}
