import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DashboardLayoutComponent } from '../../core/layout/dashboard-layout/dashboard-layout.component';
import { StatisticsComponent } from './statistics/statistics.component';
import { ItemDetailModalComponent } from './statistics/item-detail-modal/item-detail-modal.component';
import { RequestApprovalsComponent } from './request-approvals/request-approvals.component';
import { StockApprovalsComponent } from './stock-approvals/stock-approvals.component';
import { InventoryViewComponent } from './inventory-view/inventory-view.component';
import { UserManagementComponent } from './user-management/user-management.component';
import { ClerkWorkerApplicationsComponent } from '../clerk/requests/worker-applications/worker-applications.component';
import { MatDialogModule } from '@angular/material/dialog';
import { NgChartsModule } from 'ng2-charts';

const routes: Routes = [
  {
    path: '',
    component: DashboardLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadChildren: () => import('./dashboard/dashboard.module').then(m => m.DashboardModule)
      },
      {
        path: 'requests',
        component: RequestApprovalsComponent
      },
      {
        path: 'stock',
        component: StockApprovalsComponent
      },
      {
        path: 'inventory',
        component: InventoryViewComponent
      },
      {
        path: 'users',
        component: UserManagementComponent
      },
      {
        path: 'worker-applications',
        component: ClerkWorkerApplicationsComponent
      },
      {
        path: 'stats',
        component: StatisticsComponent
      }
    ]
  }
];

@NgModule({
  declarations: [
    StatisticsComponent,
    ItemDetailModalComponent,
    UserManagementComponent,
    RequestApprovalsComponent,
    StockApprovalsComponent,
    InventoryViewComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes),
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    NgChartsModule
  ]
})
export class HodModule { }
