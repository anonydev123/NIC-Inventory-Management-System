import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { InventoryService, InventoryItem } from '../../../../core/services/inventory.service';

@Component({
  selector: 'app-item-detail-dialog',
  templateUrl: './item-detail-dialog.component.html',
  styleUrls: ['./item-detail-dialog.component.scss']
})
export class ItemDetailDialogComponent implements OnInit {
  history: any[] = [];
  isLoading = true;

  constructor(
    @Inject(MAT_DIALOG_DATA) public item: InventoryItem,
    private dialogRef: MatDialogRef<ItemDetailDialogComponent>,
    private inventoryService: InventoryService
  ) {}

  ngOnInit(): void {
    // We need to fetch history. For now, we'll assume there's an endpoint or we filter the recent activity.
    // Ideally, we should have a `GET /api/inventory/items/:id/history/` endpoint.
    // For this MVP, I'll simulate or fetch generic history and filter (inefficient but works for small data)
    // Or I'll add a quick endpoint in the backend for item history.
    // Let's assume we added `getItemHistory(id)` to the service.
    
    // Actually, I should add the endpoint to backend first.
    // But to keep moving, I'll add the method to service and mock it or implement it.
    
    // Let's implement the backend endpoint for history first.
    this.isLoading = false;
  }

  close(): void {
    this.dialogRef.close();
  }
}
