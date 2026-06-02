import { Component, OnInit } from '@angular/core';
import { InventoryService, InventoryItem } from '../../../core/services/inventory.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-clerk-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  currentUser: User | null = null;
  summary = {
    lowStock: 0,
    pendingIssues: 0,
    stockVerifications: 0,
    totalItems: 0
  };
  
  inventoryItems: InventoryItem[] = [];
  pendingRequests: any[] = [];
  inventoryColumns: string[] = ['item_name', 'brand', 'category', 'description', 'unit', 'total_quantity', 'available_quantity'];
  requestColumns: string[] = ['date', 'worker', 'items', 'status', 'actions'];
  isLoadingInventory = false;
  isLoadingRequests = false;

  constructor(
    private inventoryService: InventoryService,
    private authService: AuthService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    const userRole = this.currentUser?.role?.toUpperCase();
    
    if (userRole && ['CLERK', 'ADMIN', 'SUPER_HEAD'].includes(userRole)) {
      this.loadSummary();
      this.loadInventory();
      this.loadPendingRequests();
    }
  }

  loadSummary(): void {
    this.inventoryService.getClerkSummary().subscribe({
      next: (data) => this.summary = data,
      error: (err) => console.error('Error loading clerk summary', err)
    });
  }

  loadInventory(): void {
    this.isLoadingInventory = true;
    this.inventoryService.getItems().subscribe({
      next: (res: any) => {
        this.inventoryItems = Array.isArray(res) ? res : (res.results || []);
        this.isLoadingInventory = false;
      },
      error: (err) => {
        console.error('Error loading inventory', err);
        this.isLoadingInventory = false;
      }
    });
  }

  loadPendingRequests(): void {
    this.isLoadingRequests = true;
    this.inventoryService.getPendingRequests().subscribe({
      next: (res: any) => {
        const allRequests = Array.isArray(res) ? res : (res.results || []);
        // Clerk needs to see PENDING_CLERK (for verification), ON_HOLD, and APPROVED (for issuance)
        this.pendingRequests = allRequests.filter((r: any) => 
          r.status === 'PENDING_CLERK' || r.status === 'APPROVED' || r.status === 'ON_HOLD'
        );
        this.isLoadingRequests = false;
      },
      error: (err) => {
        console.error('Error loading pending requests', err);
        this.isLoadingRequests = false;
      }
    });
  }
}
