import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LayoutModule } from '@angular/cdk/layout';
import { MaterialModule } from './material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DashboardLayoutComponent } from '../../core/layout/dashboard-layout/dashboard-layout.component';
import { InventoryTableComponent } from './components/inventory-table/inventory-table.component';
import { RequestHistoryModalComponent } from './components/request-history-modal/request-history-modal.component';
import { ClerkWorkerApplicationsComponent } from '../clerk/requests/worker-applications/worker-applications.component';

@NgModule({
  declarations: [
    DashboardLayoutComponent,
    InventoryTableComponent,
    RequestHistoryModalComponent,
    ClerkWorkerApplicationsComponent
  ],
  imports: [
    CommonModule,
    MaterialModule,
    RouterModule,
    LayoutModule,
    FormsModule,
    ReactiveFormsModule
  ],
  exports: [
    MaterialModule,
    DashboardLayoutComponent,
    InventoryTableComponent,
    RequestHistoryModalComponent,
    ClerkWorkerApplicationsComponent,
    FormsModule,
    ReactiveFormsModule
  ]
})
export class SharedModule { }
