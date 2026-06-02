import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { InventoryService, InventoryItem } from '../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';

@Component({
  selector: 'app-request-item',
  templateUrl: './request-item.component.html',
  styleUrls: ['./request-item.component.scss']
})
export class RequestItemComponent implements OnInit {
  requestForm: FormGroup;
  items: InventoryItem[] = [];
  filteredItems: InventoryItem[] = [];
  categories: any[] = [];
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private router: Router
  ) {
    this.requestForm = this.fb.group({
      item_id: [null],
      category_id: [null],
      quantity: [1, [Validators.min(1)]],
      custom_text: ['']
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadItems();
    
    // Conditional validation
    this.requestForm.get('item_id')?.valueChanges.subscribe((val: number | null) => {
      const customTextControl = this.requestForm.get('custom_text');
      if (!val) {
        customTextControl?.setValidators([Validators.required, Validators.minLength(5)]);
      } else {
        customTextControl?.clearValidators();
      }
      customTextControl?.updateValueAndValidity();
    });
  }

  loadCategories(): void {
    this.inventoryService.getCategories().subscribe({
      next: (res: any) => {
        this.categories = Array.isArray(res) ? res : (res.results || []);
      },
      error: (err: any) => console.error('Error loading categories', err)
    });
  }

  loadItems(): void {
    this.inventoryService.getItems().subscribe({
      next: (res: any) => {
        console.log('Worker Request Items Raw:', res);
        const results: InventoryItem[] = Array.isArray(res) ? res : (res.results || []);
        // Show approved items in their department
        this.items = results.filter((item: InventoryItem) => 
          item.status === 'APPROVED'
        );
        this.filterItems();
      },
      error: (err: any) => console.error('Error loading items', err)
    });
  }

  filterItems(): void {
    const categoryId = this.requestForm.get('category_id')?.value;
    console.log('Filtering Request Items by Category:', categoryId);

    if (categoryId) {
      // Robust filtering checking both ID and Category Name
      this.filteredItems = this.items.filter(item => 
        String(item.category) === String(categoryId) || 
        item.category_name === categoryId
      );
    } else {
      this.filteredItems = this.items;
    }
    
    if (categoryId && this.filteredItems.length === 0) {
      console.warn('Request Item Filter mismatch! Selected:', categoryId, 'Sample Item:', this.items[0]);
    }

    // If current selected item is not in filtered list, reset it
    const currentItemId = this.requestForm.get('item_id')?.value;
    if (currentItemId && !this.filteredItems.find(i => i.id === currentItemId)) {
      this.requestForm.patchValue({ item_id: null });
    }
  }

  onSubmit(): void {
    if (this.requestForm.invalid) return;

    const { item_id, quantity, custom_text } = this.requestForm.value;
    const requestItems = item_id ? [{ inventory_item: item_id, quantity_requested: quantity }] : [];

    if (requestItems.length === 0 && !custom_text) {
      this.toastr.error('Please select an item or describe what you need.');
      return;
    }

    this.isLoading = true;
    this.inventoryService.createRequest(requestItems, custom_text).subscribe({
      next: () => {
        this.toastr.success('Request sent to Inventory Manager for verification.');
        this.requestForm.reset({ quantity: 1 });
        this.router.navigate(['/worker/dashboard']);
      },
      error: (err: any) => {
        this.toastr.error(err.error?.message || 'Failed to submit request.');
        this.isLoading = false;
      }
    });
  }
}
