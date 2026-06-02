import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { InventoryService } from '../../../core/services/inventory.service';
import { ItemRequest } from '../../../core/models/request.model';
import { RequestHistoryModalComponent } from '../../shared/components/request-history-modal/request-history-modal.component';

@Component({
  selector: 'app-all-applications',
  templateUrl: './all-applications.component.html',
  styleUrls: ['./all-applications.component.scss']
})
export class AllApplicationsComponent implements OnInit {
  requests: ItemRequest[] = [];
  searchText: string = '';
  isLoading = true;

  constructor(
    private inventoryService: InventoryService,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    this.loadAllRequests();
  }

  loadAllRequests() {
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

  get filteredRequests(): ItemRequest[] {
    // Show PENDING, APPROVED, COLLECTED, COMPLETED, or REJECTED as requested
    const allowedStatuses = [
      'PENDING_CLERK', 
      'FORWARDED_TO_HOD', 
      'APPROVED',
      'READY_FOR_COLLECTION', 
      'COLLECTED', 
      'COMPLETED', 
      'REJECTED',
      'ISSUED' // Including ISSUED just in case
    ];
    
    return this.requests.filter(req => {
      const matchesStatus = req.status && allowedStatuses.includes(req.status);
      const matchesSearch = !this.searchText || 
        req.application_id?.toLowerCase().includes(this.searchText.toLowerCase()) || 
        req.item_name?.toLowerCase().includes(this.searchText.toLowerCase());
      return matchesStatus && matchesSearch;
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
}
