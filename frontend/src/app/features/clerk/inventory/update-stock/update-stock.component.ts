import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { InventoryService } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';

@Component({
  selector: 'app-update-stock',
  templateUrl: './update-stock.component.html',
  styleUrls: ['./update-stock.component.scss']
})
export class UpdateStockComponent implements OnInit {
  updateForm: FormGroup;
  items: any[] = [];
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private router: Router
  ) {
    this.updateForm = this.fb.group({
      item: ['', Validators.required],
      quantity_to_add: ['', [Validators.required, Validators.min(1)]],
      remarks: ['']
    });
  }

  ngOnInit(): void {
    this.loadItems();
  }

  loadItems() {
    this.inventoryService.getItems({ status: 'APPROVED' }).subscribe({
      next: (res: any) => {
        const rawItems = Array.isArray(res) ? res : (res.results || []);
        this.items = this.deDuplicateItems(rawItems);
      },
      error: () => this.toastr.error('Failed to load items')
    });
  }

  deDuplicateItems(items: any[]): any[] {
    const itemMap = new Map<string, any>();

    items.forEach(item => {
      const key = `${item.item_name.toLowerCase()}_${item.category}`;
      if (itemMap.has(key)) {
        const existingItem = itemMap.get(key)!;
        existingItem.available_quantity += item.available_quantity;
        existingItem.total_quantity += item.total_quantity;
      } else {
        itemMap.set(key, { ...item });
      }
    });

    return Array.from(itemMap.values());
  }

  onSubmit() {
    if (this.updateForm.invalid) return;

    this.isLoading = true;
    const selectedItem = this.updateForm.get('item')?.value;
    const quantityToAdd = this.updateForm.get('quantity_to_add')?.value;
    const remarks = this.updateForm.get('remarks')?.value;

    // We map the update into a StockAdditionRequest for unified backend handling
    const stockRequest = {
      item_name: selectedItem.item_name,
      category: selectedItem.category,
      quantity: quantityToAdd,
      unit: selectedItem.unit,
      description: selectedItem.description || '',
      remarks: remarks || `Stock update for existing item: ${selectedItem.item_name}`
    };

    this.inventoryService.createStockAdditionRequest(stockRequest).subscribe({
      next: () => {
        this.toastr.success('Stock update request sent to HOD');
        this.router.navigate(['/clerk-dashboard/dashboard']);
      },
      error: (err) => {
        this.toastr.error(err.error?.error || 'Failed to send request');
        this.isLoading = false;
      }
    });
  }
}
