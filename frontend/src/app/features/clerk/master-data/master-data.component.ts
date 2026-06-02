import { Component, OnInit } from '@angular/core';
import { InventoryService, InventoryCategory, Brand } from '../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-master-data',
  templateUrl: './master-data.component.html',
  styleUrls: ['./master-data.component.scss']
})
export class MasterDataComponent implements OnInit {
  categories: InventoryCategory[] = [];
  brands: Brand[] = [];
  
  newCategoryName: string = '';
  newCategoryDescription: string = '';
  newBrandName: string = '';
  
  editingCategoryId: number | null = null;
  editingBrandId: number | null = null;
  
  isLoadingCategories = false;
  isLoadingBrands = false;

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadBrands();
  }

  loadCategories(): void {
    this.isLoadingCategories = true;
    this.inventoryService.getCategories().subscribe({
      next: (data: any) => {
        this.categories = data;
        this.isLoadingCategories = false;
      },
      error: (err: any) => {
        this.toastr.error('Failed to load categories');
        this.isLoadingCategories = false;
      }
    });
  }

  loadBrands(): void {
    this.isLoadingBrands = true;
    this.inventoryService.getBrands().subscribe({
      next: (data: any) => {
        this.brands = data;
        this.isLoadingBrands = false;
      },
      error: (err: any) => {
        this.toastr.error('Failed to load brands');
        this.isLoadingBrands = false;
      }
    });
  }

  addCategory(): void {
    if (!this.newCategoryName.trim()) {
      this.toastr.warning('Category name is required');
      return;
    }

    const data = {
      name: this.newCategoryName.trim(),
      description: this.newCategoryDescription.trim()
    };

    if (this.editingCategoryId) {
      this.inventoryService.updateCategory(this.editingCategoryId, data).subscribe({
        next: () => {
          this.toastr.success('Category updated successfully');
          this.resetCategoryForm();
          this.loadCategories();
        },
        error: (err: any) => this.toastr.error(err.error?.name?.[0] || 'Failed to update category')
      });
    } else {
      this.inventoryService.createCategory(data).subscribe({
        next: () => {
          this.toastr.success('Category added successfully');
          this.resetCategoryForm();
          this.loadCategories();
        },
        error: (err: any) => this.toastr.error(err.error?.name?.[0] || 'Failed to add category')
      });
    }
  }

  editCategory(category: InventoryCategory): void {
    this.editingCategoryId = category.id;
    this.newCategoryName = category.name;
    this.newCategoryDescription = category.description || '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deleteCategory(id: number): void {
    if (confirm('Are you sure you want to delete this category? This might fail if items are linked to it.')) {
      this.inventoryService.deleteCategory(id).subscribe({
        next: () => {
          this.toastr.success('Category deleted successfully');
          this.loadCategories();
        },
        error: (err: any) => this.toastr.error('Failed to delete category. It might be in use.')
      });
    }
  }

  resetCategoryForm(): void {
    this.editingCategoryId = null;
    this.newCategoryName = '';
    this.newCategoryDescription = '';
  }

  addBrand(): void {
    if (!this.newBrandName.trim()) {
      this.toastr.warning('Brand name is required');
      return;
    }

    const data = { name: this.newBrandName.trim() };

    if (this.editingBrandId) {
      this.inventoryService.updateBrand(this.editingBrandId, data).subscribe({
        next: () => {
          this.toastr.success('Brand updated successfully');
          this.resetBrandForm();
          this.loadBrands();
        },
        error: (err: any) => this.toastr.error(err.error?.name?.[0] || 'Failed to update brand')
      });
    } else {
      this.inventoryService.createBrand(data).subscribe({
        next: () => {
          this.toastr.success('Brand added successfully');
          this.resetBrandForm();
          this.loadBrands();
        },
        error: (err: any) => this.toastr.error(err.error?.name?.[0] || 'Failed to add brand')
      });
    }
  }

  editBrand(brand: Brand): void {
    this.editingBrandId = brand.id;
    this.newBrandName = brand.name;
  }

  deleteBrand(id: number): void {
    if (confirm('Are you sure you want to delete this brand?')) {
      this.inventoryService.deleteBrand(id).subscribe({
        next: () => {
          this.toastr.success('Brand deleted successfully');
          this.loadBrands();
        },
        error: (err: any) => this.toastr.error('Failed to delete brand. It might be in use.')
      });
    }
  }

  resetBrandForm(): void {
    this.editingBrandId = null;
    this.newBrandName = '';
  }
}
