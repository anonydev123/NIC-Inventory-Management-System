import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { InventoryService } from '../../../../core/services/inventory.service';

export interface RequestRemark {
  id: number;
  user_name: string;
  user_role: string;
  remark: string;
  from_status: string;
  to_status: string;
  timestamp: string;
}

@Component({
  selector: 'app-request-history-modal',
  templateUrl: './request-history-modal.component.html',
  styleUrls: ['./request-history-modal.component.scss']
})
export class RequestHistoryModalComponent implements OnInit {
  remarks: RequestRemark[] = [];
  isLoading = true;

  constructor(
    public dialogRef: MatDialogRef<RequestHistoryModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { requestId: number, applicationId: string },
    private inventoryService: InventoryService
  ) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory() {
    this.isLoading = true;
    this.inventoryService.getRequestRemarks(this.data.requestId).subscribe({
      next: (res: RequestRemark[]) => {
        this.remarks = res;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading history:', err);
        this.isLoading = false;
      }
    });
  }

  getStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      'PENDING_CLERK': 'Pending Inventory Manager',
      'PENDING_HOD': 'Pending HOD Approval',
      'READY_FOR_COLLECTION': 'Ready for Collection',
      'COLLECTED': 'Collected',
      'APPROVED': 'Approved',
      'ISSUED': 'Issued',
      'REJECTED': 'Rejected'
    };
    return labels[status] || status;
  }
}
