import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { InventoryService, InventoryItem } from '../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-request-items',
  templateUrl: './request-items.component.html',
  styleUrls: ['./request-items.component.scss']
})
export class RequestItemsComponent implements OnInit {
  requestForm: FormGroup;
  items: InventoryItem[] = [];
  filteredItems: InventoryItem[] = [];
  categories: any[] = [];
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.requestForm = this.fb.group({
      inventory_item: ['', Validators.required],
      quantity_requested: [1, [Validators.required, Validators.min(1)]],
      reason: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadItems();
  }

  loadCategories() {
    this.inventoryService.getCategories().subscribe({
      next: (res: any) => {
        this.categories = Array.isArray(res) ? res : (res.results || []);
      },
      error: (err) => console.error('Error loading categories', err)
    });
  }

  loadItems() {
    this.inventoryService.getItems().subscribe({
      next: (res: any) => {
        // Handle both direct array and paginated response
        const results = Array.isArray(res) ? res : (res.results || []);
        this.items = results;
        this.filteredItems = results;
        
        // Check for itemId in query params after items are loaded
        this.route.queryParams.subscribe(params => {
          if (params['itemId']) {
            const itemId = +params['itemId'];
            const item = this.items.find(i => i.id === itemId);
            if (item) {
              this.requestForm.patchValue({
                inventory_item: item.id
              });
            }
          }
        });
      },
      error: (err) => {
        this.toastr.error('Failed to load items');
      }
    });
  }

  onSubmit() {
    if (this.requestForm.valid) {
      this.isLoading = true;
      const formData = this.requestForm.value;
      
      // Construct payload
      // We support single item request for now based on the UI description
      const payload = [
        {
          inventory_item: formData.inventory_item,
          quantity_requested: formData.quantity_requested
        }
      ];

      this.inventoryService.createRequest(payload, formData.reason).subscribe({
        next: () => {
          this.toastr.success('Request submitted successfully');
          this.router.navigate(['/requests/my-requests']);
        },
        error: (err) => {
          this.toastr.error('Failed to submit request');
          this.isLoading = false;
        }
      });
    }
  }
}
