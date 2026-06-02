import { Component, OnInit } from '@angular/core';
import { InventoryService } from '../../../core/services/inventory.service';
import { AuthService } from '../../../core/services/auth.service';
import { ItemRequest } from '../../../core/models/request.model';
import { User } from '../../../core/models/user.model';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-hod-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  currentUser: User | null = null;
  pendingApprovalsCount = 0;
  pendingStockRequestsCount = 0;
  pendingUsersCount = 0;
  totalInventoryItems = 0;
  isLoading = false;
  today = new Date();

  // For the unified approval table
  pendingStockAdditions: any[] = [];
  pendingWorkerRequests: ItemRequest[] = [];
  stockColumns: string[] = ['date', 'clerk', 'item', 'quantity', 'actions'];
  requestColumns: string[] = ['date', 'worker', 'item', 'quantity', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private authService: AuthService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    
    // Safety Check: Verify role
    if (this.currentUser) {
      const role = this.currentUser.role.toUpperCase();
      const isSuperuser = this.currentUser.is_superuser;
      const isAdmin = role === 'ADMIN';
      
      if (role !== 'HOD' && role !== 'SUPER_HEAD' && !isSuperuser && !isAdmin) {
        this.toastr.error('Unauthorized access to HOD Dashboard');
        this.authService.logout();
        return;
      }

      // Only load data if user is authorized
      this.loadCounts();
      this.loadPendingStockRequests();
      this.loadPendingWorkerRequests();
    } else {
      this.authService.logout();
      return;
    }
  }

  loadCounts(): void {
    this.isLoading = true;
    
    // Load HOD Dashboard Summary (Unified Counts)
    this.inventoryService.getHodSummary().subscribe({
      next: (summary: any) => {
        this.pendingApprovalsCount = summary.pendingWorkerRequests;
        this.pendingStockRequestsCount = summary.pendingStockAdditions;
        this.totalInventoryItems = summary.totalInventoryItems;
      },
      error: (err: any) => {
        this.toastr.error('Failed to load dashboard summary');
      }
    });

    // Load Pending User Registrations
    this.authService.getPendingUsers().subscribe({
      next: (users: any[]) => {
        this.pendingUsersCount = users.length;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  loadPendingStockRequests(): void {
    this.inventoryService.getPendingStockAdditions().subscribe({
      next: (response: any) => {
        this.pendingStockAdditions = response.results || response;
        this.pendingStockRequestsCount = this.pendingStockAdditions.length;
      },
      error: (err: any) => {
        this.toastr.error('Failed to load pending stock additions');
      }
    });
  }

  loadPendingWorkerRequests(): void {
    this.inventoryService.getPendingRequests().subscribe({
      next: (response: any) => {
        this.pendingWorkerRequests = response.results || response;
        // Filter for FORWARDED_TO_HOD if we only want pending in this specific dashboard table
        // But the user wants "History", so let's keep it all or at least consistent.
        // Actually, dashboard usually shows pending. The "All Applications" page shows history.
        // The user said "mismatched HOD/Clerk dashboard counters (non-empty counts with empty tables)".
        // So the table should match the counter (which is pending).
        this.pendingWorkerRequests = this.pendingWorkerRequests.filter(r => r.status === 'FORWARDED_TO_HOD');
      },
      error: (err: any) => {
        this.toastr.error('Failed to load pending worker requests');
      }
    });
  }

  approveStockRequest(requestId: number): void {
    this.isLoading = true;
    this.inventoryService.approveRejectStockAddition(requestId, 'APPROVED').subscribe({
      next: () => {
        this.toastr.success('Stock addition approved');
        this.loadCounts(); // Refresh summary counts
        this.loadPendingStockRequests();
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error('Approval failed');
        this.isLoading = false;
      }
    });
  }

  rejectStockRequest(requestId: number): void {
    const remarks = prompt('Enter rejection reason:');
    if (!remarks) return;

    this.isLoading = true;
    this.inventoryService.approveRejectStockAddition(requestId, 'REJECTED', remarks).subscribe({
      next: () => {
        this.toastr.success('Stock addition rejected');
        this.loadCounts(); // Refresh summary counts
        this.loadPendingStockRequests();
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error('Rejection failed');
        this.isLoading = false;
      }
    });
  }

  approveRequest(requestId: number): void {
    this.isLoading = true;
    this.inventoryService.approveRejectRequest(requestId, 'APPROVED').subscribe({
      next: () => {
        this.toastr.success('Request approved');
        this.loadCounts();
        this.loadPendingWorkerRequests();
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Approval failed');
        this.isLoading = false;
      }
    });
  }

  rejectRequest(requestId: number): void {
    const remarks = prompt('Enter rejection reason:');
    if (!remarks) return;

    this.isLoading = true;
    this.inventoryService.approveRejectRequest(requestId, 'REJECTED', remarks).subscribe({
      next: () => {
        this.toastr.success('Request rejected');
        this.loadCounts();
        this.loadPendingWorkerRequests();
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Rejection failed');
        this.isLoading = false;
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PENDING_CLERK': return 'status-pending';
      case 'FORWARDED_TO_HOD': return 'status-pending';
      case 'PENDING_HOD': return 'status-pending';
      case 'APPROVED': return 'status-approved';
      case 'STOCKED': return 'status-approved';
      case 'REJECTED': return 'status-rejected';
      default: return '';
    }
  }
}
