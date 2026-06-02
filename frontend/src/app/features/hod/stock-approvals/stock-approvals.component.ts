import { Component, OnInit } from '@angular/core';
import { InventoryService } from '../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-stock-approvals',
  templateUrl: './stock-approvals.component.html',
  styleUrls: ['./stock-approvals.component.scss']
})
export class StockApprovalsComponent implements OnInit {
  pendingStockRequests: any[] = [];
  isLoading = false;
  stockColumns: string[] = ['date', 'clerk', 'item', 'quantity', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const role = user?.role?.toUpperCase();
    
    // Only load pending stock additions if user is HOD, ADMIN, or SUPER_HEAD
    if (role && ['HOD', 'ADMIN', 'SUPER_HEAD'].includes(role)) {
      this.loadPendingStockRequests();
    } else {
      this.isLoading = false;
    }
  }

  loadPendingStockRequests(): void {
    this.isLoading = true;
    this.inventoryService.getPendingStockAdditions().subscribe({
      next: (response: any) => {
        // Unwrap and filter for only PENDING_HOD status
        const results = response.results || response;
        this.pendingStockRequests = results.filter((req: any) => req.status === 'PENDING_HOD');
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Failed to load pending stock additions');
        this.isLoading = false;
      }
    });
  }

  approveStockRequest(requestId: number): void {
    this.isLoading = true;
    this.inventoryService.approveRejectStockAddition(requestId, 'APPROVED').subscribe({
      next: () => {
        this.toastr.success('Stock addition approved');
        this.loadPendingStockRequests();
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Approval failed');
        this.isLoading = false;
      }
    });
  }

  rejectStockRequest(requestId: number): void {
    const reason = prompt('Enter rejection reason:');
    if (reason === null) return;

    this.isLoading = true;
    this.inventoryService.approveRejectStockAddition(requestId, 'REJECTED', reason).subscribe({
      next: () => {
        this.toastr.success('Stock addition rejected');
        this.loadPendingStockRequests();
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Rejection failed');
        this.isLoading = false;
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PENDING_HOD': return 'status-pending';
      case 'APPROVED': return 'status-approved';
      case 'REJECTED': return 'status-rejected';
      default: return '';
    }
  }
}
