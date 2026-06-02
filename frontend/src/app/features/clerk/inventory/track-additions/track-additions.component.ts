import { Component, OnInit } from '@angular/core';
import { InventoryService, StockAdditionRequest } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-clerk-track-additions',
  templateUrl: './track-additions.component.html',
  styleUrls: ['./track-additions.component.scss']
})
export class ClerkTrackAdditionsComponent implements OnInit {
  requests: StockAdditionRequest[] = [];
  isLoading = false;
  displayedColumns: string[] = ['date', 'item_name', 'brand', 'category', 'quantity', 'status', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.isLoading = true;
    this.inventoryService.getStockAdditionRequests().subscribe({
      next: (res: any) => {
        this.requests = Array.isArray(res) ? res : (res.results || []);
        this.isLoading = false;
      },
      error: (err) => {
        this.toastr.error('Failed to load stock addition requests');
        this.isLoading = false;
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PENDING_HOD': return 'status-pending';
      case 'APPROVED': return 'status-approved';
      case 'STOCKED': return 'status-approved'; // STOCKED is also completed
      case 'REJECTED': return 'status-rejected';
      default: return '';
    }
  }

  getStatusLabel(status: string, clerkStatus?: string): string {
    if (clerkStatus) return clerkStatus;
    switch (status) {
      case 'PENDING_HOD': return 'Pending HOD Approval';
      case 'APPROVED': return 'Approved';
      case 'STOCKED': return 'Stocked';
      case 'REJECTED': return 'Rejected';
      default: return status;
    }
  }

  viewDetails(req: StockAdditionRequest): void {
    // Implement view details logic (e.g., open a dialog)
    this.toastr.info(`Details for ${req.item_name}: ${req.remarks || 'No remarks'}`);
  }
}
