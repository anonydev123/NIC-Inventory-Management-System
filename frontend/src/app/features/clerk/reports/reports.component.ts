import { Component, OnInit, ViewChild } from '@angular/core';
import { InventoryService } from '../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.scss']
})
export class ReportsComponent implements OnInit {
  @ViewChild(BaseChartDirective) chart: BaseChartDirective | undefined;

  financialYears: string[] = [];
  months = [
    { name: 'All Months', value: '' },
    { name: 'January', value: '1' },
    { name: 'February', value: '2' },
    { name: 'March', value: '3' },
    { name: 'April', value: '4' },
    { name: 'May', value: '5' },
    { name: 'June', value: '6' },
    { name: 'July', value: '7' },
    { name: 'August', value: '8' },
    { name: 'September', value: '9' },
    { name: 'October', value: '10' },
    { name: 'November', value: '11' },
    { name: 'December', value: '12' }
  ];

  selectedFY: string = '';
  selectedMonth: string = '';
  
  stats: any = {
    year_wise_totals: [],
    month_wise_usage: [],
    worker_wise_usage: []
  };
  
  isLoading = false;

  // Chart Configurations
  public barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    scales: {
      x: {},
      y: {
        min: 0,
        ticks: {
          stepSize: 1
        }
      }
    },
    plugins: {
      legend: {
        display: true,
      }
    }
  };
  public barChartType: ChartType = 'bar';

  public yearChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [
      { data: [], label: 'Quantity Issued', backgroundColor: '#3b82f6' }
    ]
  };

  public monthChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [
      { data: [], label: 'Monthly Usage', backgroundColor: '#10b981' }
    ]
  };

  public workerChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [
      { data: [], label: 'Items Claimed', backgroundColor: '#f59e0b' }
    ]
  };

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.generateFYOptions();
    this.loadStats();
  }

  generateFYOptions(): void {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth(); // 0-indexed, so 3 is April
    
    // Default FY
    let startYear = currentMonth >= 3 ? currentYear : currentYear - 1;
    this.selectedFY = `${startYear}-${startYear + 1}`;
    
    // Add past 5 years to dropdown
    for (let i = 0; i < 5; i++) {
      const year = startYear - i;
      this.financialYears.push(`${year}-${year + 1}`);
    }
  }

  loadStats(): void {
    if (!this.selectedFY) return;
    
    this.isLoading = true;
    this.inventoryService.getFinancialYearStats(this.selectedFY, this.selectedMonth).subscribe({
      next: (data: any) => {
        this.stats = data;
        this.updateCharts();
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error('Failed to load statistics');
        this.isLoading = false;
      }
    });
  }

  updateCharts(): void {
    // Update Year-Wise Chart
    this.yearChartData = {
      labels: this.stats.year_wise_totals.map((i: any) => i.inventory_item__item_name),
      datasets: [
        { 
          data: this.stats.year_wise_totals.map((i: any) => i.total_issued), 
          label: 'Quantity Issued', 
          backgroundColor: '#3b82f6' 
        }
      ]
    };

    // Update Month-Wise Chart
    this.monthChartData = {
      labels: this.stats.month_wise_usage.map((i: any) => {
        const d = new Date(i.month);
        return d.toLocaleString('default', { month: 'short' }) + ' ' + d.getFullYear();
      }),
      datasets: [
        { 
          data: this.stats.month_wise_usage.map((i: any) => i.total_issued), 
          label: 'Monthly Usage', 
          backgroundColor: '#10b981' 
        }
      ]
    };

    // Update Worker-Wise Chart
    this.workerChartData = {
      labels: this.stats.worker_wise_usage.map((i: any) => i.request__requester__username),
      datasets: [
        { 
          data: this.stats.worker_wise_usage.map((i: any) => i.total_issued), 
          label: 'Items Claimed', 
          backgroundColor: '#f59e0b' 
        }
      ]
    };
  }

  onFilterChange(): void {
    this.loadStats();
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '--';
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }

  downloadPDF(type: 'year' | 'month' | 'worker'): void {
    const doc = new jsPDF();
    const fy = this.selectedFY;
    const monthName = this.months.find(m => m.value === this.selectedMonth)?.name || '';
    const displayFY = this.selectedMonth ? `${fy} (${monthName})` : fy;
    
    let title = '';
    let head: any[] = [];
    let body: any[] = [];

    if (type === 'year') {
      title = `Year-Wise Item Totals Report - FY ${displayFY}`;
      head = [['Item Name', 'Brand', 'Category', 'Total Issued']];
      body = this.stats.year_wise_totals.map((i: any) => [
        i.inventory_item__item_name,
        i.inventory_item__brand__name || 'N/A',
        i.inventory_item__category__name,
        i.total_issued
      ]);
    } else if (type === 'month') {
      title = `Month-Wise Usage Report - FY ${displayFY}`;
      head = [['Month', 'Item', 'Issued', 'Issuance Date']];
      body = this.stats.month_wise_usage.map((i: any) => [
        new Date(i.month).toLocaleString('default', { month: 'long', year: 'numeric' }),
        i.inventory_item__item_name,
        i.total_issued,
        this.formatDate(i.month)
      ]);
    } else if (type === 'worker') {
      title = `Worker-Wise Usage Report - FY ${displayFY}`;
      head = [['Employee', 'Item', 'Issued', 'Issuance Date']];
      body = this.stats.worker_wise_usage.map((i: any) => [
        `${i.request__requester__first_name} ${i.request__requester__last_name} (@${i.request__requester__username})`,
        i.inventory_item__item_name,
        i.total_issued,
        this.formatDate(i.updated_at || i.date_issued || i.month)
      ]);
    }

    doc.setFontSize(18);
    doc.text(title, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

    autoTable(doc, {
      head: head,
      body: body,
      startY: 35,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246] },
      styles: { 
        fontSize: 9,
        overflow: 'linebreak'
      }
    });

    const filename = this.selectedMonth ? `${type}_report_${fy}_month_${this.selectedMonth}.pdf` : `${type}_report_${fy}.pdf`;
    doc.save(filename);
  }

  downloadCSV(): void {
    if (!this.selectedFY) return;
    
    this.isLoading = true;
    this.inventoryService.exportFinancialYearCSV(this.selectedFY, this.selectedMonth).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const filename = this.selectedMonth ? `inventory_report_${this.selectedFY}_month_${this.selectedMonth}.csv` : `inventory_report_${this.selectedFY}.csv`;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.isLoading = false;
        this.toastr.success('Report downloaded successfully');
      },
      error: (err: any) => {
        this.toastr.error('Failed to download report');
        this.isLoading = false;
      }
    });
  }
}
