import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { InventoryService, ItemRequest } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { RequestHistoryModalComponent } from '../../../shared/components/request-history-modal/request-history-modal.component';

@Component({
  selector: 'app-on-hold-requests',
  templateUrl: './on-hold-requests.component.html',
  styleUrls: ['./on-hold-requests.component.scss']
})
export class OnHoldRequestsComponent implements OnInit {
  onHoldRequests: ItemRequest[] = [];
  isLoading = false;
  displayedColumns: string[] = ['application_id', 'date', 'requester', 'item_name', 'quantity', 'status', 'remarks', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadOnHoldRequests();
  }

  loadOnHoldRequests(): void {
    this.isLoading = true;
    this.inventoryService.getPendingRequests().subscribe({
      next: (res: any) => {
        const results = Array.isArray(res) ? res : (res.results || []);
        
        // Filter for ON_HOLD status
        this.onHoldRequests = results.filter((req: ItemRequest) => req.status === 'ON_HOLD');
        
        this.isLoading = false;
      },
      error: (err) => {
        console.error('API Error fetching on-hold requests:', err);
        this.toastr.error('Failed to load on-hold requests');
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

  refresh(): void {
    this.loadOnHoldRequests();
  }

  isLowStock(item: any): boolean {
    if (item.available_stock === 'N/A - New Item' || item.available_stock === null) return false;
    return Number(item.quantity_requested) > Number(item.available_stock);
  }
}
