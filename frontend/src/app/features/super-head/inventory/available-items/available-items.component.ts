import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { InventoryService, InventoryItem } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { MatDialog } from '@angular/material/dialog';
import { ItemDetailDialogComponent } from '../../dashboard/item-detail-dialog/item-detail-dialog.component';

@Component({
  selector: 'app-available-items',
  templateUrl: './available-items.component.html',
  styleUrls: ['./available-items.component.scss']
})
export class AvailableItemsComponent implements OnInit {
  items: InventoryItem[] = [];
  isLoading = false;
  displayedColumns: string[] = ['name', 'category', 'description', 'quantity', 'actions'];
  showPendingApproval = false;

  constructor(
    private inventoryService: InventoryService,
    private router: Router,
    private toastr: ToastrService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadAvailableItems();
  }

  loadAvailableItems(): void {
    this.isLoading = true;
    const params: any = {};
    if (this.showPendingApproval) {
      params.status = 'PENDING_APPROVAL';
    } else {
      params.status = 'APPROVED';
    }

    this.inventoryService.getItems(params).subscribe({
      next: (data: any) => {
        this.items = Array.isArray(data) ? data : data.results || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error('Failed to load available items');
        this.isLoading = false;
      }
    });
  }

  togglePendingApproval(): void {
    this.showPendingApproval = !this.showPendingApproval;
    this.loadAvailableItems();
  }

  requestItem(item: any): void {
    this.router.navigate(['/requests/request-items'], { 
      queryParams: { itemId: item.id } 
    });
  }

  openItemDetails(item: InventoryItem): void {
    this.dialog.open(ItemDetailDialogComponent, {
      width: '600px',
      data: item
    });
  }
}
