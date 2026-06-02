import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ItemRequest, RequestItem } from '../models/request.model';

export { ItemRequest, RequestItem };

export interface InventoryItem {
  id: number;
  item_name: string;
  name?: string;     // Added as optional to fix compilation error
  category: any;
  category_name?: string;
  brand_name?: string;
  description: string;
  unit: string;
  total_quantity: number;
  available_quantity: number;
  minimum_stock_level: number;
  created_by?: number;
  created_at?: string;
  updated_at?: string;
  status: string; // PENDING_APPROVAL or APPROVED
}

export interface InventoryCategory {
  id: number;
  name: string;
  description: string;
}

export interface Brand {
  id: number;
  name: string;
  created_at?: string;
}

export interface StockAdditionRequest {
  id: number;
  clerk_name: string;
  item_name: string;
  quantity: number;
  total_quantity: number;
  available_quantity: number;
  unit: string;
  status: string;
  clerk_status?: string;
  created_at: string;
  remarks?: string;
}

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private apiUrl = `${environment.apiUrl}/inventory`;

  constructor(private http: HttpClient) {}

  // Core Inventory Methods
  getItems(params?: any): Observable<any> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get<any>(`${this.apiUrl}/items/`, { params: httpParams });
  }

  getItem(id: number): Observable<InventoryItem> {
    return this.http.get<InventoryItem>(`${this.apiUrl}/items/${id}/`);
  }

  createItem(data: any): Observable<InventoryItem> {
    return this.http.post<InventoryItem>(`${this.apiUrl}/items/`, data);
  }

  updateItem(id: number, data: any): Observable<InventoryItem> {
    return this.http.put<InventoryItem>(`${this.apiUrl}/items/${id}/`, data);
  }

  deleteItem(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/items/${id}/`);
  }

  getCategories(): Observable<InventoryCategory[]> {
    return this.http.get<InventoryCategory[]>(`${this.apiUrl}/categories/`);
  }

  createCategory(data: any): Observable<InventoryCategory> {
    return this.http.post<InventoryCategory>(`${this.apiUrl}/categories/`, data);
  }

  updateCategory(id: number, data: any): Observable<InventoryCategory> {
    return this.http.put<InventoryCategory>(`${this.apiUrl}/categories/${id}/`, data);
  }

  deleteCategory(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/categories/${id}/`);
  }

  // Brand Methods
  getBrands(): Observable<Brand[]> {
    return this.http.get<Brand[]>(`${this.apiUrl}/brands/`);
  }

  createBrand(data: any): Observable<Brand> {
    return this.http.post<Brand>(`${this.apiUrl}/brands/`, data);
  }

  updateBrand(id: number, data: any): Observable<Brand> {
    return this.http.put<Brand>(`${this.apiUrl}/brands/${id}/`, data);
  }

  deleteBrand(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/brands/${id}/`);
  }

  // Stock Operations
  addStock(itemId: number, quantity: number, notes: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/items/add_stock/`, {
      item_id: itemId,
      quantity: quantity,
      notes: notes
    });
  }

  issueItem(data: { item_id: number, issued_to_id: number, quantity: number, notes: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/clerk/issue-item/`, data);
  }

  receiveItem(data: { item_id: number, quantity: number, notes: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/clerk/receive-item/`, data);
  }

  // Request Methods (Worker/HOD)
  createRequest(items: RequestItem[], reason: string = ''): Observable<ItemRequest> {
    return this.http.post<ItemRequest>(`${this.apiUrl}/requests/`, { items, reason });
  }

  getMyRequests(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/requests/`);
  }

  getPendingRequests(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/requests/`);
  }

  verifyStock(requestId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/verify_stock/`, {});
  }

  verifyForward(requestId: number, remark: string, quantity?: number, items?: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/verify_forward/`, { 
      remark, 
      quantity,
      items // Added for multi-item quantity override support
    });
  }

  verifyForwardAction(requestId: number, remark: string, items: any[], action: 'FORWARD' | 'REJECT' | 'HOLD'): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/verify_forward/`, { 
      remark, 
      items,
      action
    });
  }

  getRequestRemarks(requestId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/requests/${requestId}/remarks/`);
  }

  issueRequest(requestId: number, serialNumbers?: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/issue_request/`, { serial_numbers: serialNumbers });
  }

  cancelRequest(requestId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/cancel_request/`, {});
  }

  returnRequest(requestId: number, data: { is_damaged: boolean, return_remarks: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/return_request/`, data);
  }

  receiveReturn(requestId: number, data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/verify_return/`, data);
  }

  getReturnRequests(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/requests/?status=PENDING_RETURN_VERIFICATION`);
  }

  confirmCollection(requestId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/confirm_collection/`, {});
  }

  approveRejectRequest(requestId: number, action: 'APPROVED' | 'REJECTED', remarks: string = ''): Observable<any> {
    return this.http.post(`${this.apiUrl}/requests/${requestId}/approve_reject/`, { action, remarks });
  }

  // Stock Update Requests
  getStockUpdateRequests(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/stock-update-requests/`);
  }

  createStockUpdateRequest(data: { item: number, quantity_to_add: number }): Observable<any> {
    return this.http.post(`${this.apiUrl}/stock-update-requests/`, data);
  }

  approveStockUpdate(id: number, remarks: string = ''): Observable<any> {
    return this.http.post(`${this.apiUrl}/stock-update-requests/${id}/approve/`, { remarks });
  }

  rejectStockUpdate(id: number, remarks: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/stock-update-requests/${id}/reject/`, { remarks });
  }

  // Stock Addition Requests (Clerk -> HOD)
  getStockAdditionRequests(): Observable<StockAdditionRequest[]> {
    return this.http.get<StockAdditionRequest[]>(`${this.apiUrl}/stock-addition-requests/`);
  }

  getPendingStockAdditions(): Observable<StockAdditionRequest[]> {
    // Backend now filters this by department and status='PENDING_HOD' for HODs
    return this.http.get<StockAdditionRequest[]>(`${this.apiUrl}/stock-addition-requests/`);
  }

  createStockAdditionRequest(data: any): Observable<StockAdditionRequest> {
    return this.http.post<StockAdditionRequest>(`${this.apiUrl}/stock-addition-requests/`, data);
  }

  approveRejectStockAddition(requestId: number, action: 'APPROVED' | 'REJECTED', remarks?: string): Observable<any> {
    const actionPath = action === 'APPROVED' ? 'approve' : 'reject';
    const url = `${this.apiUrl}/stock-addition-requests/${requestId}/${actionPath}/`;
    return this.http.post(url, { remarks });
  }

  // HOD Administrative/Legacy Methods
  approveInventoryItem(itemId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/items/${itemId}/approve_inventory/`, {});
  }

  getPendingInventory(): Observable<InventoryItem[]> {
    return this.http.get<InventoryItem[]>(`${this.apiUrl}/items/`, { params: { status: 'PENDING_APPROVAL' } });
  }

  getInventoryStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/stats/`);
  }

  // New FY Statistics
  getFinancialYearStats(fy: string, month?: string): Observable<any> {
    let params = new HttpParams().set('financial_year', fy);
    if (month) {
      params = params.set('month', month);
    }
    return this.http.get(`${this.apiUrl}/requests/statistics/`, { params });
  }

  exportFinancialYearCSV(fy: string, month?: string): Observable<Blob> {
    let params = new HttpParams().set('financial_year', fy);
    if (month) {
      params = params.set('month', month);
    }
    return this.http.get(`${this.apiUrl}/requests/export_csv/`, {
      params,
      responseType: 'blob'
    });
  }

  // Statistics ViewSet Methods
  getStatsSummary(): Observable<any> {
    return this.http.get(`${this.apiUrl}/statistics/summary/`);
  }

  getTopItems(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/statistics/top_items/`);
  }

  getApprovedItems(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/statistics/approved_items/`);
  }

  getTopRequesters(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/statistics/top_requesters/`);
  }

  getItemWorkerDetail(itemId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/statistics/item-detail/${itemId}/`);
  }

  getItemRequestDetails(itemId: number, period: 'month' | 'year' = 'month'): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/statistics/details/`, {
      params: { item_id: itemId.toString(), period: period }
    });
  }

  getStatusDistribution(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/statistics/status_distribution/`);
  }

  getHodSummary(): Observable<any> {
    return this.http.get(`${this.apiUrl}/requests/hod_summary/`);
  }

  getClerkSummary(): Observable<any> {
    return this.http.get(`${this.apiUrl}/requests/clerk_summary/`);
  }
}
