import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { InventoryService, ItemRequest } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { RequestHistoryModalComponent } from '../../../shared/components/request-history-modal/request-history-modal.component';

@Component({
  selector: 'app-pending-requests',
  templateUrl: './pending-requests.component.html',
  styleUrls: ['./pending-requests.component.scss']
})
export class PendingRequestsComponent implements OnInit {
  pendingRequests: ItemRequest[] = [];
  isLoading = false;
  remarksMap: { [key: number]: string } = {};
  displayedColumns: string[] = ['application_id', 'date', 'requester', 'item_name', 'quantity', 'status', 'remarks', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    // No mock data - rely on load
    this.loadPendingRequests();
  }

  loadPendingRequests(): void {
    this.isLoading = true;
    this.inventoryService.getPendingRequests().subscribe({
      next: (res: any) => {
        const results = Array.isArray(res) ? res : (res.results || []);
        
        // Action Required: Only show requests that are currently pending Clerk verification
        this.pendingRequests = results.filter((req: ItemRequest) => req.status === 'PENDING_CLERK');
        
        this.isLoading = false;
      },
      error: (err) => {
        console.error('API Error fetching requests:', err);
        this.toastr.error('Failed to load requests');
        this.isLoading = false;
      }
    });
  }

  verifyRequest(request: ItemRequest, action: 'FORWARD' | 'REJECT' | 'HOLD' = 'FORWARD'): void {
    if (!request.id) return;
    
    const remark = request.clerk_remarks?.trim();
    if (!remark) {
      this.toastr.warning('Remark is mandatory before performing this action');
      return;
    }

    this.isLoading = true;
    
    // We'll use the items from the request which includes our updated quantity_requested
    // The backend verify_forward now handles 'action' parameter
    this.inventoryService.verifyForwardAction(request.id, remark, request.items || [], action).subscribe({
      next: (res: any) => {
        this.toastr.success(res.message || 'Action completed successfully');
        this.refresh();
      },
      error: (err) => {
        this.toastr.error(err.error?.error || 'Action failed');
        this.isLoading = false;
      }
    });
  }

  viewHistory(request: ItemRequest): void {
    if (!request.id) return;
    this.dialog.open(RequestHistoryModalComponent, {
      width: '600px',
      data: { 
        requestId: request.id,
        applicationId: request.application_id
      }
    });
  }

  issueItem(request: ItemRequest): void {
    if (!request.id) return;
    this.isLoading = true;
    this.inventoryService.issueRequest(request.id).subscribe({
      next: () => {
        this.toastr.success('Items physically issued and stock updated');
        this.refresh();
      },
      error: (err) => {
        this.toastr.error(err.error?.error || 'Issuance failed');
        this.isLoading = false;
      }
    });
  }

  refresh(): void {
    this.loadPendingRequests();
  }

  getItemSummary(request: ItemRequest): string {
    if (!request.items || !Array.isArray(request.items)) return 'No items';
    return request.items.map((item: any) => `${item.item_name || 'Item'} (${item.quantity_requested})`).join(', ');
  }

  getTotalQty(request: ItemRequest): number {
    if (request.quantity) return request.quantity;
    if (!request.items || !Array.isArray(request.items)) return 0;
    return request.items.reduce((sum, item) => sum + (item.quantity_requested || 0), 0);
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'STOCK_VERIFIED': return 'status-verified';
      case 'HOD_APPROVED': return 'status-approved';
      case 'CLERK_REJECTED':
      case 'HOD_REJECTED': return 'status-rejected';
      case 'ISSUED': return 'status-issued';
      case 'ON_HOLD': return 'status-hold';
      default: return 'status-default';
    }
  }

  isLowStock(item: any): boolean {
    if (item.available_stock === 'N/A - New Item' || item.available_stock === null) return false;
    return Number(item.quantity_requested) > Number(item.available_stock);
  }
}
