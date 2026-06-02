import { Component, OnInit } from '@angular/core';
import { InventoryService, ItemRequest, InventoryItem } from '../../../core/services/inventory.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { ToastrService } from 'ngx-toastr';
import { MatDialog } from '@angular/material/dialog';
import { ItemDetailDialogComponent } from './item-detail-dialog/item-detail-dialog.component';

interface ExtendedItemRequest extends ItemRequest {
  tempRemarks?: string;
}

@Component({
  selector: 'app-super-head-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  currentUser: User | null = null;
  stats = {
    totalRequests: 0,
    pendingApprovals: 0,
    pendingInventory: 0
  };
  
  pendingRequests: ExtendedItemRequest[] = [];
  pendingInventory: InventoryItem[] = [];
  monthlyStats: any[] = [];
  topProducts: any[] = [];

  constructor(
    private inventoryService: InventoryService,
    private authService: AuthService,
    private toastr: ToastrService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    const role = this.currentUser?.role?.toUpperCase();

    // Only load data if user is SUPER_HEAD or ADMIN
    if (role && ['SUPER_HEAD', 'ADMIN'].includes(role)) {
      this.loadData();
      this.loadStats();
    }
  }

  loadStats(): void {
    this.inventoryService.getInventoryStats().subscribe({
      next: (data: any) => {
        this.monthlyStats = data.monthly_requests;
        this.topProducts = data.top_products;
      },
      error: (err: any) => console.error('Error loading stats', err)
    });
  }

  loadData(): void {
    // 1. Load Requests
    this.inventoryService.getPendingRequests().subscribe({
      next: (res: any) => {
        const requests = Array.isArray(res) ? res : (res.results || []);
        // Filter for PENDING_SUPER_HEAD
        this.pendingRequests = requests.filter((r: ItemRequest) => r.status === 'PENDING_SUPER_HEAD');
        this.stats.totalRequests = requests.length; // Approximate total
        this.stats.pendingApprovals = this.pendingRequests.length;
      },
      error: (err: any) => console.error('Error loading requests', err)
    });

    // 2. Load Pending Inventory
    this.inventoryService.getPendingInventory().subscribe({
      next: (items: InventoryItem[]) => {
        this.pendingInventory = items;
        this.stats.pendingInventory = items.length;
      },
      error: (err: any) => console.error('Error loading inventory', err)
    });
  }

  processRequest(req: ExtendedItemRequest, action: 'APPROVED' | 'REJECTED'): void {
    if (req.id === undefined) return;
    
    this.inventoryService.approveRejectRequest(req.id, action, req.tempRemarks || '').subscribe({
      next: () => {
        this.toastr.success(`Request ${action.toLowerCase()} successfully`);
        this.loadData();
      },
      error: (err: any) => this.toastr.error('Failed to process request')
    });
  }

  approveInventory(item: InventoryItem): void {
    this.inventoryService.approveInventoryItem(item.id).subscribe({
      next: () => {
        this.toastr.success('Inventory item approved');
        this.loadData();
      },
      error: (err: any) => this.toastr.error('Failed to approve item')
    });
  }

  openItemDetails(item: InventoryItem): void {
    this.dialog.open(ItemDetailDialogComponent, {
      width: '600px',
      data: item
    });
  }
}
