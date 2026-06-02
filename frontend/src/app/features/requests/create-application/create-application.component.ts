import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { InventoryService, InventoryItem, InventoryCategory } from '../../../core/services/inventory.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';

@Component({
  selector: 'app-create-application',
  templateUrl: './create-application.component.html',
  styleUrls: ['./create-application.component.scss']
})
export class CreateApplicationComponent implements OnInit {
  applicationForm: FormGroup;
  categories: InventoryCategory[] = [];
  allItems: InventoryItem[] = [];
  filteredItemsMap: { [key: number]: InventoryItem[] } = {};
  isLoading = false;
  isMultipleMode = false;
  isWorker = false;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private authService: AuthService,
    private toastr: ToastrService,
    private router: Router
  ) {
    this.applicationForm = this.fb.group({
      selectionMode: ['single'],
      items: this.fb.array([this.createItemRow()]),
      reason: ['', [Validators.required, Validators.minLength(5)]]
    });
  }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.isWorker = user?.role?.toUpperCase() === 'WORKER';
    });
    this.loadCategories();
    this.loadAllItems();
    
    // Watch selection mode changes
    this.applicationForm.get('selectionMode')?.valueChanges.subscribe(mode => {
      this.isMultipleMode = mode === 'multiple';
      this.resetItemsArray();
    });
  }

  get items(): FormArray {
    return this.applicationForm.get('items') as FormArray;
  }

  createItemRow(): FormGroup {
    const row = this.fb.group({
      categoryId: [null, Validators.required],
      itemId: [null],
      customText: [''],
      quantity: [1, [Validators.required, Validators.min(1)]]
    });

    // Handle dynamic validation for itemId vs customText
    row.get('itemId')?.valueChanges.subscribe(val => {
      const customControl = row.get('customText');
      if (val === null) {
        customControl?.setValidators([Validators.required]);
      } else {
        customControl?.clearValidators();
      }
      customControl?.updateValueAndValidity();
    });

    // Initial check for itemId null
    if (row.get('itemId')?.value === null) {
      row.get('customText')?.setValidators([Validators.required]);
    }

    return row;
  }

  addItemRow(): void {
    if (this.items.length < 10) {
      this.items.push(this.createItemRow());
    } else {
      this.toastr.warning('Maximum 10 items allowed per application');
    }
  }

  removeItemRow(index: number): void {
    if (this.items.length > 1) {
      this.items.removeAt(index);
      delete this.filteredItemsMap[index];
    }
  }

  resetItemsArray(): void {
    while (this.items.length !== 0) {
      this.items.removeAt(0);
    }
    this.items.push(this.createItemRow());
    this.filteredItemsMap = {};
  }

  loadCategories(): void {
    this.inventoryService.getCategories().subscribe({
      next: (res: any) => this.categories = Array.isArray(res) ? res : (res.results || []),
      error: (err) => console.error('Error loading categories', err)
    });
  }

  loadAllItems(): void {
    this.inventoryService.getItems().subscribe({
      next: (res: any) => {
        const rawItems = Array.isArray(res) ? res : (res.results || []);
        // Dropdown deduplication: Combine items with same name and category
        this.allItems = this.deDuplicateItemsByName(rawItems);
      },
      error: (err) => console.error('Error loading items', err)
    });
  }

  /**
   * Deduplicate items for the dropdown list by Name + Category.
   * This ensures the worker sees unique item names.
   */
  deDuplicateItemsByName(items: InventoryItem[]): InventoryItem[] {
    const itemMap = new Map<string, InventoryItem>();

    items.forEach(item => {
      const key = `${item.item_name.toLowerCase()}_${(item.category as any).id || item.category}`;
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

  /**
   * Deduplicate items for the submission payload by Strict ID.
   * Ensures distinct items (CCTV, Pen) stay separate even if in same category.
   * Combines quantities only if the EXACT same item ID is selected multiple times.
   */
  deDuplicateItemsById(items: any[]): any[] {
    const uniqueItemsMap = new Map<number, any>();
    const customItems: any[] = [];

    items.forEach(item => {
      const itemId = Number(item.inventory_item || item.item_id || item.id);
      
      if (itemId) {
        if (uniqueItemsMap.has(itemId)) {
          const existing = uniqueItemsMap.get(itemId);
          existing.quantity_requested = Number(existing.quantity_requested) + Number(item.quantity_requested);
        } else {
          uniqueItemsMap.set(itemId, { ...item, quantity_requested: Number(item.quantity_requested) });
        }
      } else if (item.custom_item_name) {
        customItems.push({ ...item });
      }
    });

    return [...Array.from(uniqueItemsMap.values()), ...customItems];
  }

  onCategoryChange(index: number): void {
    const categoryId = this.items.at(index).get('categoryId')?.value;
    if (categoryId) {
      this.filteredItemsMap[index] = this.allItems.filter(item => 
        (item.category as any) === categoryId || (item.category as any).id === categoryId
      );
      // Reset item selection for this row
      this.items.at(index).patchValue({ itemId: null });
    } else {
      this.filteredItemsMap[index] = [];
    }
  }

  onSubmit(): void {
    if (this.applicationForm.invalid) {
      this.toastr.error('Please fill all required fields correctly');
      return;
    }

    const formValue = this.applicationForm.value;
    
    // Map raw form values to payload objects
    const rawItems = formValue.items.map((item: any) => ({
      inventory_item: item.itemId,
      quantity_requested: item.quantity,
      custom_item_name: item.customText
    })).filter((item: any) => item.inventory_item || item.custom_item_name);

    // Strict Deduplication: Combine quantities only if the EXACT same item ID is selected multiple times
    const itemsPayload = this.deDuplicateItemsById(rawItems);

    if (itemsPayload.length === 0) {
      this.toastr.error('At least one item must be specified (either from list or custom)');
      return;
    }

    this.isLoading = true;
    this.inventoryService.createRequest(itemsPayload, formValue.reason).subscribe({
      next: () => {
        this.toastr.success('Application submitted successfully');
        this.router.navigate(['/worker-dashboard/my-requests']);
      },
      error: (err) => {
        this.toastr.error('Failed to submit application');
        this.isLoading = false;
      }
    });
  }
}
