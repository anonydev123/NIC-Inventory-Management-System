import { Component, OnInit } from '@angular/core';
import { InventoryService } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-verify-returns',
  templateUrl: './verify-returns.component.html',
  styleUrls: ['./verify-returns.component.scss']
})
export class VerifyReturnsComponent implements OnInit {
  returnRequests: any[] = [];
  isLoading = false;
  displayedColumns = ['app_id', 'worker', 'item', 'sn', 'status', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadReturnRequests();
  }

  loadReturnRequests(): void {
    this.isLoading = true;
    this.inventoryService.getReturnRequests().subscribe({
      next: (res: any) => {
        this.returnRequests = Array.isArray(res) ? res : (res.results || []);
        this.isLoading = false;
      },
      error: () => {
        this.toastr.error('Failed to load return requests');
        this.isLoading = false;
      }
    });
  }

  processReturn(request: any, isDamaged: boolean): void {
    const remarks = prompt(`Enter ${isDamaged ? 'damage' : 'return'} remarks:`);
    if (remarks === null) return; // Cancelled

    this.isLoading = true;
    this.inventoryService.receiveReturn(request.id, {
      is_damaged: isDamaged,
      return_remarks: remarks
    }).subscribe({
      next: () => {
        this.toastr.success(`Return processed as ${isDamaged ? 'Damaged' : 'Success'}`);
        this.loadReturnRequests(); // Refresh the list immediately
      },
      error: (err) => {
        this.toastr.error(err.error?.error || 'Failed to process return');
        this.isLoading = false;
      }
    });
  }
}
