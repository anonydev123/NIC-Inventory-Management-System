import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { InventoryService } from '../../../core/services/inventory.service';
import { ItemRequest } from '../../../core/models/request.model';
import { RequestHistoryModalComponent } from '../../shared/components/request-history-modal/request-history-modal.component';

@Component({
  selector: 'app-my-requests',
  templateUrl: './my-requests.component.html',
  styleUrls: ['./my-requests.component.scss']
})
export class MyRequestsComponent implements OnInit {
  requests: ItemRequest[] = [];
  searchText: string = '';
  displayedColumns: string[] = ['items', 'clerk_check', 'hod_status', 'overall_status'];
  isLoading = true;

  constructor(
    private inventoryService: InventoryService,
    private dialog: MatDialog
  ) {}

  get filteredRequests(): ItemRequest[] {
    const activeStatuses = [
      'PENDING_CLERK', 'FORWARDED_TO_HOD', 'APPROVED', 
      'READY_FOR_COLLECTION', 'COLLECTED', 'PENDING_RETURN_VERIFICATION', 
      'RETURNED', 'RETURNED_DAMAGED', 'REJECTED', 'CANCELLED', 'COMPLETED',
      'ON_HOLD'
    ];
    return this.requests.filter(req => {
      const matchesStatus = req.status && activeStatuses.includes(req.status);
      const matchesSearch = !this.searchText || 
        req.application_id?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        req.item_name?.toLowerCase().includes(this.searchText.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }

  ngOnInit() {
    this.loadMyRequests();
  } 

  loadMyRequests() {
    this.isLoading = true;
    this.inventoryService.getMyRequests().subscribe({
      next: (res: any) => {
        this.requests = Array.isArray(res) ? res : (res.results || []);
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
      }
    });
  }

  confirmCollection(req: ItemRequest) {
    const message = `Please verify the items physically. Serial Numbers: ${req.serial_numbers || 'N/A'}\n\nAre you sure you have received these items?`;
    if (confirm(message)) {
      this.inventoryService.confirmCollection(req.id!).subscribe({
        next: () => {
          this.loadMyRequests();
        },
        error: (err) => {
          alert('Error confirming collection: ' + (err.error?.error || 'Unknown error'));
        }
      });
    }
  }

  cancelRequest(id: number) {
    if (confirm('Are you sure you want to cancel this request?')) {
      this.inventoryService.cancelRequest(id).subscribe({
        next: () => {
          this.loadMyRequests();
        },
        error: (err) => {
          alert('Error cancelling request: ' + (err.error?.error || 'Unknown error'));
        }
      });
    }
  }

  returnItems(id: number) {
    const isDamaged = confirm('Is the item damaged? Click OK for Yes, Cancel for No.');
    const remarks = prompt('Enter return reason/remarks (optional):');
    
    this.inventoryService.returnRequest(id, {
      is_damaged: isDamaged,
      return_remarks: remarks || ''
    }).subscribe({
      next: () => {
        this.loadMyRequests();
        alert('Return initiated. Please hand over the items to the clerk.');
      },
      error: (err) => {
        alert('Error initiating return: ' + (err.error?.error || 'Unknown error'));
      }
    });
  }

  viewHistory(req: ItemRequest): void {
    if (!req.id) return;
    this.dialog.open(RequestHistoryModalComponent, {
      width: '600px',
      data: { 
        requestId: req.id,
        applicationId: req.application_id
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PENDING_CLERK': return 'status-clerk';
      case 'APPROVED_CLERK': 
      case 'PENDING_HOD': return 'status-hod';
      case 'APPROVED': return 'status-ready';
      case 'ISSUED': return 'status-ready';
      case 'REJECTED': return 'status-error';
      default: return 'status-clerk';
    }
  }
}
