import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { InventoryService, InventoryItem } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';

@Component({
  selector: 'app-receive-items',
  templateUrl: './receive-items.component.html',
  styleUrls: ['./receive-items.component.scss']
})
export class ReceiveItemsComponent implements OnInit {
  receiveForm: FormGroup;
  items: InventoryItem[] = [];
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private router: Router
  ) {
    this.receiveForm = this.fb.group({
      item_id: ['', Validators.required],
      quantity: ['', [Validators.required, Validators.min(1)]],
      notes: ['']
    });
  }

  ngOnInit(): void {
    this.loadItems();
  }

  loadItems(): void {
    this.inventoryService.getItems().subscribe({
      next: (data) => this.items = data.results || data,
      error: () => this.toastr.error('Failed to load items')
    });
  }

  onSubmit(): void {
    if (this.receiveForm.invalid) return;

    this.isLoading = true;
    this.inventoryService.receiveItem(this.receiveForm.value).subscribe({
      next: () => {
        this.isLoading = false;
        this.toastr.success('Stock updated successfully');
        this.router.navigate(['/clerk/dashboard']);
      },
      error: (err) => {
        this.isLoading = false;
        this.toastr.error(err.error?.error || 'Failed to receive item');
      }
    });
  }
}
