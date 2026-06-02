import { Component, OnInit } from '@angular/core';
import { InventoryService, ItemRequest } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-clerk-worker-applications',
  templateUrl: './worker-applications.component.html',
  styleUrls: ['./worker-applications.component.scss']
})
export class ClerkWorkerApplicationsComponent implements OnInit {
  requests: ItemRequest[] = [];
  isLoading = false;
  searchText = '';
  displayedColumns: string[] = ['application_id', 'date', 'requester', 'item_name', 'quantity', 'status', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.isLoading = true;
    this.inventoryService.getPendingRequests().subscribe({
      next: (res: any) => {
        this.requests = Array.isArray(res) ? res : (res.results || []);
        this.isLoading = false;
      },
      error: (err) => {
        this.toastr.error('Failed to load employee applications');
        this.isLoading = false;
      }
    });
  }

  get filteredRequests(): ItemRequest[] {
    const allowedStatuses = [
      'PENDING_CLERK', 'FORWARDED_TO_HOD', 'APPROVED', 
      'READY_FOR_COLLECTION', 'COLLECTED', 'COMPLETED', 'REJECTED', 'ISSUED',
      'PENDING_RETURN_VERIFICATION', 'RETURNED', 'RETURNED_DAMAGED'
    ];
    return this.requests.filter(req => {
      const matchesStatus = req.status && allowedStatuses.includes(req.status);
      const matchesSearch = !this.searchText || 
        req.application_id?.toLowerCase().includes(this.searchText.toLowerCase()) || 
        this.getItemSummary(req).toLowerCase().includes(this.searchText.toLowerCase()) ||
        req.requester_name?.toLowerCase().includes(this.searchText.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PENDING_CLERK': return 'status-pending-clerk';
      case 'PENDING_HOD': return 'status-pending-hod';
      case 'FORWARDED_TO_HOD': return 'status-pending-hod';
      case 'APPROVED': return 'status-approved';
      case 'READY_FOR_COLLECTION': return 'status-approved';
      case 'REJECTED': return 'status-rejected';
      case 'ISSUED': return 'status-issued';
      case 'COLLECTED': return 'status-collected';
      case 'COMPLETED': return 'status-completed';
      case 'PENDING_RETURN_VERIFICATION': return 'status-pending-clerk';
      case 'RETURNED': return 'status-completed';
      case 'RETURNED_DAMAGED': return 'status-rejected';
      default: return '';
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'PENDING_CLERK': return 'Awaiting My Verification';
      case 'PENDING_HOD': return 'Pending HOD Approval';
      case 'FORWARDED_TO_HOD': return 'Pending HOD Approval';
      case 'APPROVED': return 'Approved - Ready to Issue';
      case 'READY_FOR_COLLECTION': return 'Approved - Ready to Issue';
      case 'REJECTED': return 'Rejected';
      case 'ISSUED': return 'Issued';
      case 'COLLECTED': return 'Collected';
      case 'COMPLETED': return 'Completed';
      case 'PENDING_RETURN_VERIFICATION': return 'Return Pending Verification';
      case 'RETURNED': return 'Returned to Stock';
      case 'RETURNED_DAMAGED': return 'Returned (Damaged)';
      default: return status;
    }
  }

  receiveReturn(requestId: number): void {
    const isDamaged = confirm('Is the item damaged? Click OK for YES, Cancel for NO.');
    const remarks = prompt('Enter return remarks (optional):');
    
    this.isLoading = true;
    this.inventoryService.receiveReturn(requestId, {
      is_damaged: isDamaged,
      return_remarks: remarks || ''
    }).subscribe({
      next: () => {
        this.toastr.success(`Return processed successfully as ${isDamaged ? 'Damaged' : 'Usable'}`);
        this.loadRequests();
      },
      error: (err) => {
        this.toastr.error('Failed to process return: ' + (err.error?.error || 'Unknown error'));
        this.isLoading = false;
      }
    });
  }

  getItemSummary(request: ItemRequest): string {
    if (request.item_name) return request.item_name;
    if (!request.items || !Array.isArray(request.items)) return 'No items';
    return request.items.map((item: any) => `${item.item_name || 'Item'} (${item.quantity_requested})`).join(', ');
  }

  getTotalQty(request: ItemRequest): number {
    if (request.quantity) return request.quantity;
    if (!request.items || !Array.isArray(request.items)) return 0;
    return request.items.reduce((sum, item) => sum + (item.quantity_requested || 0), 0);
  }

  downloadSlip(req: ItemRequest): void {
    this.isLoading = true;
    this.inventoryService.getRequestRemarks(req.id!).subscribe({
      next: (remarks: any[]) => {
        this.generatePDF(req, remarks);
        this.isLoading = false;
      },
      error: () => {
        this.generatePDF(req, []);
        this.isLoading = false;
      }
    });
  }

  private generatePDF(req: ItemRequest, remarks: any[]): void {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(18);
    doc.setTextColor(0, 86, 179); // Deep Blue
    doc.text('NIC INVENTORY MANAGEMENT SYSTEM', 105, 15, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setTextColor(40);
    doc.text('OFFICIAL ISSUE SLIP / APPLICATION SUMMARY', 105, 25, { align: 'center' });
    
    doc.setDrawColor(200);
    doc.line(20, 30, 190, 30);

    // Basic Info
    doc.setFontSize(11);
    doc.text(`Application ID: ${req?.application_id || 'N/A'}`, 20, 40);
    doc.text(`Requester: ${req?.requester_name || 'N/A'}`, 20, 48);
    doc.text(`Department: ${req?.department_name || 'N/A'}`, 20, 56);
    doc.text(`Date: ${req?.created_at ? new Date(req.created_at).toLocaleDateString() : 'N/A'}`, 140, 40);
    doc.text(`Status: ${this.getStatusLabel(req?.status || 'N/A')}`, 140, 48);

    // Items Table
    const tableData = (req?.items || []).map(item => [
      item?.item_name || 'N/A',
      item?.quantity_requested?.toString() || '0',
      item?.item_unit || 'Units'
    ]);

    autoTable(doc, {
      startY: 65,
      head: [['Item Name', 'Quantity', 'Unit']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [0, 86, 179] }
    });

    // Remarks Section
    const finalY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFontSize(12);
    doc.setTextColor(0, 86, 179);
    doc.text('APPROVAL & VERIFICATION TRAIL', 20, finalY);
    
    doc.setDrawColor(220);
    doc.line(20, finalY + 2, 190, finalY + 2);

    let currentY = finalY + 10;
    doc.setFontSize(10);
    doc.setTextColor(60);

    if (remarks && remarks.length > 0) {
      remarks.forEach((rem: any) => {
        const dateStr = new Date(rem.timestamp).toLocaleString();
        const roleStr = rem.user_role ? `[${rem.user_role}]` : '';
        const text = `${dateStr} - ${rem.user_name} ${roleStr}: ${rem.remark}`;
        const splitText = doc.splitTextToSize(text, 160);
        
        if (currentY + (splitText.length * 5) > 280) {
          doc.addPage();
          currentY = 20;
        }
        
        doc.text(splitText, 25, currentY);
        currentY += (splitText.length * 5) + 2;
      });
    } else {
      doc.text('No remarks recorded for this application.', 25, currentY);
    }

    // Purpose
    if (req.reason) {
      currentY += 10;
      doc.setFontSize(11);
      doc.setTextColor(0, 86, 179);
      doc.text('PURPOSE / REASON:', 20, currentY);
      doc.setFontSize(10);
      doc.setTextColor(60);
      const splitReason = doc.splitTextToSize(req.reason, 160);
      doc.text(splitReason, 25, currentY + 7);
    }

    // Footer/Signatures
    const footerY = 270;
    doc.setDrawColor(200);
    doc.line(20, footerY, 70, footerY);
    doc.line(140, footerY, 190, footerY);
    doc.setFontSize(9);
    doc.text('Inventory Manager Signature', 35, footerY + 5);
    doc.text('HOD Signature', 155, footerY + 5);

    doc.save(`Issue_Slip_${req.application_id}.pdf`);
  }
}
