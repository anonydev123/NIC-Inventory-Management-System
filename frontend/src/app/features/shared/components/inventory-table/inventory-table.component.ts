import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { InventoryService, InventoryItem } from '../../../../core/services/inventory.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-inventory-table',
  templateUrl: './inventory-table.component.html',
  styleUrls: ['./inventory-table.component.scss']
})
export class InventoryTableComponent implements OnInit {
  @Input() editable: boolean = false;

  displayedColumns: string[] = ['item_name', 'category', 'description', 'unit', 'total_quantity', 'available_quantity'];
  dataSource!: MatTableDataSource<InventoryItem>;
  isLoading = true;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private inventoryService: InventoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    if (this.editable) {
      this.displayedColumns.push('actions');
    }
    this.loadData();
    
    // Initialize filter predicate
    this.dataSource = new MatTableDataSource();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.setupFilterPredicate();
  }
  
  // Custom filter states
  private filterValues = {
    search: '',
    lowStock: false
  };

  setupFilterPredicate() {
    this.dataSource.filterPredicate = (data: InventoryItem, filter: string) => {
      // 1. Check Low Stock
      if (this.filterValues.lowStock) {
        if (data.available_quantity > data.minimum_stock_level) {
          return false;
        }
      }
      
      // 2. Check Search Term
      if (this.filterValues.search) {
        const searchStr = this.filterValues.search.toLowerCase();
        const dataStr = Object.keys(data).reduce((currentTerm: string, key: string) => {
          return currentTerm + (data as any)[key] + '◬';
        }, '').toLowerCase();
        
        if (dataStr.indexOf(searchStr) === -1) {
          return false;
        }
      }
      
      return true;
    };
  }

  loadData(): void {
    this.isLoading = true;
    this.inventoryService.getItems().subscribe({
      next: (data) => {
        // Handle pagination response if backend uses pagination
        const items = data.results ? data.results : data;
        this.dataSource.data = items; // Update data directly
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.setupFilterPredicate(); // Re-apply predicate to new datasource
        this.isLoading = false;
      },
      error: (error) => {
        this.toastr.error('Failed to load inventory items.');
        this.isLoading = false;
      }
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.filterValues.search = filterValue.trim();
    this.dataSource.filter = JSON.stringify(this.filterValues); // Trigger filter
    
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  applyLowStockFilter() {
    this.filterValues.lowStock = !this.filterValues.lowStock; // Toggle
    this.dataSource.filter = JSON.stringify(this.filterValues); // Trigger filter
    
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }
}
