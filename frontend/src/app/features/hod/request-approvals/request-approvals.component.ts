import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { InventoryService } from '../../../core/services/inventory.service';
import { ItemRequest } from '../../../core/models/request.model';
import { ToastrService } from 'ngx-toastr';
import { RequestHistoryModalComponent } from '../../shared/components/request-history-modal/request-history-modal.component';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-request-approvals',
  templateUrl: './request-approvals.component.html',
  styleUrls: ['./request-approvals.component.scss']
})
export class RequestApprovalsComponent implements OnInit {
  pendingApprovals: ItemRequest[] = [];
  isLoading = false;
  displayedColumns: string[] = ['date', 'requester', 'items', 'history', 'actions'];

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    const user = (this as any).authService?.getCurrentUser() || JSON.parse(localStorage.getItem('user') || '{}');
    const role = user?.role?.toUpperCase();
    
    // Only load pending approvals if user is HOD, ADMIN, or SUPER_HEAD
    if (role && ['HOD', 'ADMIN', 'SUPER_HEAD'].includes(role)) {
      this.loadPendingApprovals();
    } else {
      this.isLoading = false;
    }
  }

  loadPendingApprovals(): void {
    this.isLoading = true;
    this.inventoryService.getPendingRequests().subscribe({
      next: (requests: any) => {
        const results = Array.isArray(requests) ? requests : (requests.results || []);
        
        // As a Superuser, show all requests for verification. 
        // As a HOD, show only those forwarded for approval.
        const user = (this as any).authService?.getCurrentUser() || JSON.parse(localStorage.getItem('user') || '{}');
        const isSuperuser = user.is_superuser;

        if (isSuperuser) {
          this.pendingApprovals = results;
        } else {
          // Inbox: Only show requests that are explicitly waiting for HOD action
          // Once Approved or Rejected, they should be removed from this actionable queue
          this.pendingApprovals = results.filter((req: ItemRequest) => 
            req.status === 'FORWARDED_TO_HOD' || req.status === 'PENDING_HOD'
          );
        }
        
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error('Failed to load pending approvals');
        this.isLoading = false;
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

  approveRequest(requestId: number): void {
    const remarks = prompt('Enter approval remarks (optional):') || 'Approved by HOD';
    
    this.isLoading = true;
    this.inventoryService.approveRejectRequest(requestId, 'APPROVED', remarks).subscribe({
      next: () => {
        this.toastr.success('Request approved successfully');
        this.loadPendingApprovals();
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Approval failed');
        this.isLoading = false;
      }
    });
  }

  rejectRequest(requestId: number): void {
    const remarks = prompt('Enter rejection reason (mandatory):');
    if (!remarks || !remarks.trim()) {
      this.toastr.warning('Rejection reason is mandatory');
      return;
    }

    this.isLoading = true;
    this.inventoryService.approveRejectRequest(requestId, 'REJECTED', remarks).subscribe({
      next: () => {
        this.toastr.success('Request rejected');
        this.loadPendingApprovals();
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Rejection failed');
        this.isLoading = false;
      }
    });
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
    doc.text(`Status: ${req?.status || 'N/A'}`, 140, 48);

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
