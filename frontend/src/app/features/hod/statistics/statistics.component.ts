import { Component, OnInit } from '@angular/core';
import { InventoryService } from '../../../core/services/inventory.service';
import { AuthService } from '../../../core/services/auth.service';
import { MatDialog } from '@angular/material/dialog';
import { ItemDetailModalComponent } from './item-detail-modal/item-detail-modal.component';
import { ChartConfiguration, ChartData, ChartType, Chart, registerables } from 'chart.js';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

@Component({
  selector: 'app-statistics',
  templateUrl: './statistics.component.html',
  styleUrls: ['./statistics.component.scss']
})
export class StatisticsComponent implements OnInit {
  summary: any = null;
  topItems: any[] = [];
  approvedItems: any[] = [];
  topRequesters: any[] = [];
  isLoading = true;

  // Pie Chart Configuration
  public pieChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        position: 'top',
      }
    }
  };
  public pieChartData: ChartData<'pie', number[], string | string[]> = {
    labels: ['Pending', 'Approved', 'Rejected', 'Collected'],
    datasets: [{
      data: [0, 0, 0, 0],
      backgroundColor: ['#ffcc00', '#28a745', '#dc3545', '#007bff'],
      hoverBackgroundColor: ['#ffd633', '#34ce57', '#e4606d', '#3391ff'],
      hoverBorderColor: ['#fff', '#fff', '#fff', '#fff']
    }]
  };
  public pieChartType: ChartType = 'pie';

  // Bar Chart Configuration (Demand Overview)
  public barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: '#64748b',
          font: {
            weight: 600
          }
        }
      },
      y: {
        min: 0,
        grid: {
          color: '#f1f5f9'
        },
        ticks: {
          color: '#64748b'
        }
      }
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 12,
        cornerRadius: 8,
        displayColors: false
      }
    }
  };
  public barChartType: ChartType = 'bar';
  public barChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [
      { 
        data: [], 
        label: 'Total Units Requested', 
        backgroundColor: '#1e3a8a',
        hoverBackgroundColor: '#1e40af',
        borderRadius: 6,
        barThickness: 40
      }
    ]
  };

  // Item Demand Pie Chart Configuration
  public itemDemandChartData: ChartData<'pie', number[], string | string[]> = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', 
        '#FF9F40', '#8AC7DB', '#FBC02D', '#7E57C2', '#26A69A'
      ],
      hoverOffset: 4
    }]
  };
  public itemDemandChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        position: 'right',
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const value = context.parsed || 0;
            return `${label}: ${value} Requests`;
          }
        }
      }
    },
    onClick: (event, elements, chart) => {
      if (elements.length > 0) {
        const index = elements[0].index;
        const itemName = chart.data.labels ? chart.data.labels[index] as string : '';
        const item = this.topItems.find(i => i.inventory_item__item_name === itemName);
        if (item) {
          this.viewItemDetail(item);
        }
      }
    }
  };

  itemColumns = ['rank', 'name', 'count', 'actions'];
  workerColumns = ['rank', 'name', 'count'];

  constructor(
    private inventoryService: InventoryService,
    private authService: AuthService,
    private dialog: MatDialog
  ) {
    Chart.register(...registerables);
  }

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    const userRole = user?.role?.toUpperCase();
    
    // Only load stats if user is HOD, CLERK, ADMIN, or SUPER_HEAD
    if (userRole && ['HOD', 'CLERK', 'ADMIN', 'SUPER_HEAD'].includes(userRole)) {
      this.loadAllStats();
    } else {
      this.isLoading = false;
    }
  }

  loadAllStats(): void {
    this.isLoading = true;
    
    forkJoin({
      summary: this.inventoryService.getStatsSummary().pipe(catchError(() => of(null))),
      topItems: this.inventoryService.getTopItems().pipe(catchError(() => of([]))),
      approvedItems: this.inventoryService.getApprovedItems().pipe(catchError(() => of([]))),
      topRequesters: this.inventoryService.getTopRequesters().pipe(catchError(() => of([]))),
      distribution: this.inventoryService.getStatusDistribution().pipe(catchError(() => of([])))
    }).subscribe({
      next: (results) => {
        this.summary = results.summary;
        this.topItems = results.topItems;
        this.approvedItems = results.approvedItems;
        this.topRequesters = results.topRequesters;
        this.processDistributionData(results.distribution);
        this.processItemDemandData(results.topItems);
        this.processBarChartData(results.summary?.chart_data);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading stats:', err);
        this.isLoading = false;
      }
    });
  }

  processDistributionData(data: any[]): void {
    const counts = {
      'Pending': 0,
      'Approved': 0,
      'Rejected': 0,
      'Collected': 0
    };

    data.forEach(item => {
      const status = item.status;
      if (status === 'PENDING_CLERK' || status === 'PENDING_HOD' || status === 'FORWARDED_TO_HOD') {
        counts['Pending'] += item.count;
      } else if (status === 'APPROVED' || status === 'READY_FOR_COLLECTION') {
        counts['Approved'] += item.count;
      } else if (status === 'REJECTED' || status === 'CANCELLED') {
        counts['Rejected'] += item.count;
      } else if (status === 'COLLECTED' || status === 'COMPLETED' || status === 'RETURNED') {
        counts['Collected'] += item.count;
      }
    });

    this.pieChartData.datasets[0].data = [
      counts['Pending'],
      counts['Approved'],
      counts['Rejected'],
      counts['Collected']
    ];
  }

  processItemDemandData(items: any[]): void {
    if (!items || items.length === 0) return;
    
    // Take top 10 items for the chart
    const top10 = items.slice(0, 10);
    this.itemDemandChartData.labels = top10.map(i => i.inventory_item__item_name);
    this.itemDemandChartData.datasets[0].data = top10.map(i => i.total_requests);
  }

  processBarChartData(data: any): void {
    if (!data || !data.labels || !data.counts) return;
    this.barChartData.labels = data.labels;
    this.barChartData.datasets[0].data = data.counts;
  }

  viewItemDetail(item: any): void {
    this.dialog.open(ItemDetailModalComponent, {
      width: '800px',
      data: item
    });
  }

  viewLeaderDetail(period: 'month' | 'year'): void {
    if (!this.summary) return;
    
    const itemId = period === 'month' ? this.summary.monthly_id : this.summary.yearly_id;
    const itemName = period === 'month' ? this.summary.monthly_top_item : this.summary.yearly_top_item;
    
    if (!itemId || itemName === 'No Data') return;

    this.dialog.open(ItemDetailModalComponent, {
      width: '800px',
      data: {
        id: itemId,
        item_name: itemName,
        period: period
      }
    });
  }

  downloadFullReport(): void {
    const data = document.getElementById('statistics-dashboard');
    if (!data) return;

    this.isLoading = true;
    html2canvas(data, { 
      scale: 2,
      useCORS: true,
      logging: false
    }).then(canvas => {
      const imgWidth = 208;
      const imgHeight = canvas.height * imgWidth / canvas.width;
      const contentDataURL = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const position = 0;
      
      // Add Header
      pdf.setFontSize(18);
      pdf.text('NIC Inventory Management System', 105, 10, { align: 'center' });
      pdf.setFontSize(12);
      pdf.text(`Comprehensive Statistics Report - ${new Date().toLocaleDateString()}`, 105, 18, { align: 'center' });

      pdf.addImage(contentDataURL, 'PNG', 0, 25, imgWidth, imgHeight);
      pdf.save(`NIC_Inventory_Report_${new Date().toISOString().split('T')[0]}.pdf`);
      this.isLoading = false;
    }).catch(err => {
      console.error('PDF Export Error:', err);
      this.isLoading = false;
    });
  }
}
