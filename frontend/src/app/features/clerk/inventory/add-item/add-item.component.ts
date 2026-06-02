import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { InventoryService, InventoryCategory, Brand } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';

@Component({
  selector: 'app-clerk-add-item',
  templateUrl: './add-item.component.html',
  styleUrls: ['./add-item.component.scss']
})
export class ClerkAddItemComponent implements OnInit {
  newItemForm: FormGroup;
  categories: InventoryCategory[] = [];
  brands: Brand[] = [];
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private router: Router
  ) {
    this.newItemForm = this.fb.group({
      item_name: ['', Validators.required],
      category: ['', Validators.required],
      brand: [''],
      quantity: [1, [Validators.required, Validators.min(1)]],
      description: ['']
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadBrands();
  }

  loadCategories(): void {
    this.inventoryService.getCategories().subscribe({
      next: (res: any) => {
        this.categories = Array.isArray(res) ? res : (res.results || []);
      },
      error: (err) => {
        console.error('API ERROR loading categories:', err);
        this.toastr.error('Failed to load categories');
      }
    });
  }

  loadBrands(): void {
    this.inventoryService.getBrands().subscribe({
      next: (res: any) => {
        this.brands = Array.isArray(res) ? res : (res.results || []);
      },
      error: (err) => {
        console.error('API ERROR loading brands:', err);
        this.toastr.error('Failed to load brands');
      }
    });
  }

  submitNewItem(): void {
    if (this.newItemForm.invalid) return;

    this.isLoading = true;
    const formData = this.newItemForm.value;
    
    // Creating stock addition request for HOD approval
    const requestData = {
      item_name: formData.item_name,
      category: formData.category,
      brand: formData.brand || null,
      description: formData.description,
      quantity: formData.quantity,
      unit: 'Units' // Defaulting unit as requested simplified fields
    };

    this.inventoryService.createStockAdditionRequest(requestData).subscribe({
      next: () => {
        this.isLoading = false;
        this.toastr.success('Stock addition request submitted for HOD approval');
        this.router.navigate(['/clerk-dashboard/dashboard']);
      },
      error: (err) => {
        this.isLoading = false;
        this.toastr.error(err.error?.error || 'Failed to submit request');
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/clerk-dashboard/dashboard']);
  }
}
