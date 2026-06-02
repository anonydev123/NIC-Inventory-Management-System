import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { InventoryService } from '../../../../core/services/inventory.service';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-item-detail-modal',
  templateUrl: './item-detail-modal.component.html',
  styleUrls: ['./item-detail-modal.component.scss']
})
export class ItemDetailModalComponent implements OnInit {
  details: any[] = [];
  isLoading = true;
  displayedColumns = ['app_id', 'requester_name', 'date', 'quantity', 'status'];

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<ItemDetailModalComponent>,
    private inventoryService: InventoryService
  ) {}

  ngOnInit(): void {
    this.loadDetails();
  }

  loadDetails(): void {
    this.isLoading = true;
    
    // If period is provided, use the new detailed API, otherwise use legacy worker detail
    const itemId = this.data.inventory_item__id || this.data.id;
    
    if (this.data.period) {
      this.inventoryService.getItemRequestDetails(itemId, this.data.period).subscribe({
        next: (res) => {
          this.details = res || [];
          this.isLoading = false;
        },
        error: () => {
          this.details = [];
          this.isLoading = false;
        }
      });
    } else {
      this.inventoryService.getItemWorkerDetail(itemId).subscribe({
        next: (res) => {
          this.details = res || [];
          this.isLoading = false;
        },
        error: () => {
          this.details = [];
          this.isLoading = false;
        }
      });
    }
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      'APPROVED': '#22c55e',
      'COMPLETED': '#166534',
      'PENDING_CLERK': '#eab308',
      'FORWARDED_TO_HOD': '#3b82f6',
      'REJECTED': '#ef4444',
      'CANCELLED': '#64748b'
    };
    return colors[status] || '#94a3b8';
  }

  downloadPDF(): void {
    const doc = new jsPDF();
    const itemName = this.data.inventory_item__item_name || this.data.item_name;
    const periodStr = this.data.period ? ` - ${this.data.period === 'month' ? 'Current Month' : 'Current Year'}` : '';
    
    // Add NIC Header
    doc.setFontSize(20);
    doc.setTextColor(40);
    doc.text('NIC Inventory Management System', 105, 15, { align: 'center' });
    
    doc.setFontSize(14);
    doc.text(`Demand Report: ${itemName}${periodStr}`, 105, 25, { align: 'center' });
    
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 105, 32, { align: 'center' });

    // Table data
    const tableData = this.details.map(d => [
      d.app_id || 'N/A',
      d.requester_name || d.worker_name,
      new Date(d.date).toLocaleDateString(),
      d.quantity.toString(),
      d.status
    ]);

    autoTable(doc, {
      startY: 40,
      head: [['App ID', 'Requester', 'Date', 'Qty', 'Status']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [0, 86, 179] }
    });

    doc.save(`Demand_Report_${itemName}_${new Date().toISOString().split('T')[0]}.pdf`);
  }

  close(): void {
    this.dialogRef.close();
  }
}
