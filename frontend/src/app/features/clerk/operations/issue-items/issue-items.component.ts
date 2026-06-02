import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { InventoryService, InventoryItem } from '../../../../core/services/inventory.service';
import { UserService } from '../../../../core/services/user.service';
import { ToastrService } from 'ngx-toastr';
import { User } from '../../../../core/models/user.model';

@Component({
  selector: 'app-issue-items',
  templateUrl: './issue-items.component.html',
  styleUrls: ['./issue-items.component.scss']
})
export class IssueItemsComponent implements OnInit {
  issueForm: FormGroup;
  items: InventoryItem[] = [];
  users: User[] = [];
  isLoading = false;
  selectedItemAvailableStock = 0;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private userService: UserService,
    private toastr: ToastrService
  ) {
    this.issueForm = this.fb.group({
      item_id: ['', Validators.required],
      issued_to_id: ['', Validators.required],
      quantity: ['', [Validators.required, Validators.min(1)]],
      notes: ['']
    });
  }

  ngOnInit(): void {
    this.loadItems();
    this.loadUsers();

    // Watch for item selection to update available stock validator/display
    this.issueForm.get('item_id')?.valueChanges.subscribe(itemId => {
      const item = this.items.find(i => i.id === itemId);
      if (item) {
        this.selectedItemAvailableStock = item.available_quantity;
        // Update max validator
        this.issueForm.get('quantity')?.setValidators([
          Validators.required, 
          Validators.min(1), 
          Validators.max(this.selectedItemAvailableStock)
        ]);
        this.issueForm.get('quantity')?.updateValueAndValidity();
      }
    });
  }

  loadItems(): void {
    this.inventoryService.getItems().subscribe({
      next: (data) => this.items = data.results || data,
      error: () => this.toastr.error('Failed to load items')
    });
  }

  loadUsers(): void {
    this.userService.getUsers().subscribe({
      next: (data) => this.users = data.results || data,
      error: () => this.toastr.error('Failed to load users')
    });
  }

  onSubmit(): void {
    if (this.issueForm.invalid) return;

    this.isLoading = true;
    this.inventoryService.issueItem(this.issueForm.value).subscribe({
      next: () => {
        this.isLoading = false;
        this.toastr.success('Item issued successfully');
        this.issueForm.reset();
        // Reload items to update stock
        this.loadItems();
      },
      error: (err) => {
        this.isLoading = false;
        this.toastr.error(err.error?.error || 'Failed to issue item');
      }
    });
  }
}
