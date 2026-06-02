import { Component, OnInit } from '@angular/core';
import { InventoryService, ItemRequest } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-ready-to-issue',
  templateUrl: './ready-to-issue.component.html',
  styleUrls: ['./ready-to-issue.component.scss']
})
export class ReadyToIssueComponent implements OnInit {
  readyRequests: ItemRequest[] = [];
  isLoading = false;
  displayedColumns: string[] = ['date', 'requester', 'item_name', 'quantity', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadReadyRequests();
  }

  loadReadyRequests(): void {
    this.isLoading = true;
    this.inventoryService.getPendingRequests().subscribe({
      next: (res: any) => {
        const results = Array.isArray(res) ? res : (res.results || []);
        // Only show requests approved by HOD and ready for physical issuance
        this.readyRequests = results.filter((req: ItemRequest) => 
          req.status === 'APPROVED' || req.status === 'READY_FOR_COLLECTION' || req.hod_status === 'HOD_APPROVED'
        ).map((req: ItemRequest) => {
          // Initialize serial numbers for each item in the request
          if (req.items) {
            req.items.forEach((item: any) => {
              item.temp_serial_numbers = ''; // Temporary field for UI binding
            });
          }
          return {
            ...req,
            serial_numbers: req.serial_numbers || ''
          };
        });
        this.isLoading = false;
      },
      error: (err) => {
        console.error('API Error fetching requests:', err);
        this.toastr.error('Failed to load ready requests');
        this.isLoading = false;
      }
    });
  }

  issueItems(request: any): void {
    // Collect all serial numbers from individual items
    let combinedSerials = '';
    
    if (request.items && request.items.length > 0) {
      combinedSerials = request.items
        .filter((item: any) => item.temp_serial_numbers?.trim())
        .map((item: any) => `${item.item_name}: ${item.temp_serial_numbers.trim()}`)
        .join(' | ');
    } else {
      combinedSerials = request.serial_numbers?.trim() || '';
    }

    if (!combinedSerials) {
      this.toastr.warning('Please enter serial numbers before issuing');
      return;
    }
    
    this.isLoading = true;
    this.inventoryService.issueRequest(request.id, combinedSerials).subscribe({
      next: () => {
        this.toastr.success('Items physically issued and serial numbers saved');
        this.loadReadyRequests();
      },
      error: (err) => {
        this.toastr.error(err.error?.error || 'Issuance failed');
        this.isLoading = false;
      }
    });
  }

  getItemSummary(request: ItemRequest): string {
    if (!request.items || !Array.isArray(request.items)) return 'No items';
    return request.items.map((item: any) => `${item.item_name || 'Item'} (${item.quantity_requested})`).join(', ');
  }

  getTotalQty(request: ItemRequest): number {
    if (request.quantity) return request.quantity;
    if (!request.items || !Array.isArray(request.items)) return 0;
    return request.items.reduce((sum, item) => sum + (item.quantity_requested || 0), 0);
  }
}
