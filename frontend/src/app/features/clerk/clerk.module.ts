import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { ReactiveFormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { ClerkInventoryListComponent } from './inventory/inventory-list/inventory-list.component';
import { ClerkAddItemComponent } from './inventory/add-item/add-item.component';
import { ClerkTrackAdditionsComponent } from './inventory/track-additions/track-additions.component';
import { UpdateStockComponent } from './inventory/update-stock/update-stock.component';
import { ClerkWorkerApplicationsComponent } from './requests/worker-applications/worker-applications.component';
import { IssueItemsComponent } from './operations/issue-items/issue-items.component';
import { ReceiveItemsComponent } from './operations/receive-items/receive-items.component';
import { DashboardLayoutComponent } from '../../core/layout/dashboard-layout/dashboard-layout.component';
import { PendingRequestsComponent } from './requests/pending-requests/pending-requests.component';
import { OnHoldRequestsComponent } from './requests/on-hold-requests/on-hold-requests.component';
import { MasterDataComponent } from './master-data/master-data.component';
import { ReportsComponent } from './reports/reports.component';
import { ReadyToIssueComponent } from './requests/ready-to-issue/ready-to-issue.component';
import { VerifyReturnsComponent } from './operations/verify-returns/verify-returns.component';
import { StatisticsComponent } from '../hod/statistics/statistics.component';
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
        path: 'add-items',
        component: ClerkAddItemComponent
      },
      {
        path: 'update-stock',
        component: UpdateStockComponent
      },
      {
        path: 'track-additions',
        component: ClerkTrackAdditionsComponent
      },
      {
        path: 'master-data',
        component: MasterDataComponent
      },
      {
        path: 'pending-requests',
        component: PendingRequestsComponent
      },
      {
        path: 'on-hold-requests',
        component: OnHoldRequestsComponent
      },
      {
        path: 'worker-applications',
        component: ClerkWorkerApplicationsComponent
      },
      {
        path: 'issue',
        component: ReadyToIssueComponent
      },
      {
        path: 'receive',
        component: ReceiveItemsComponent
      },
      {
        path: 'verify-returns',
        component: VerifyReturnsComponent
      },
      {
        path: 'manual-issue',
        component: IssueItemsComponent
      },
      {
        path: 'reports',
        component: ReportsComponent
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
    ClerkInventoryListComponent,
    ClerkAddItemComponent,
    UpdateStockComponent,
    ClerkTrackAdditionsComponent,
    IssueItemsComponent,
    ReceiveItemsComponent,
    VerifyReturnsComponent,
    PendingRequestsComponent,
    OnHoldRequestsComponent,
    MasterDataComponent,
    ReportsComponent,
    ReadyToIssueComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    ReactiveFormsModule,
    MatTabsModule,
    RouterModule.forChild(routes),
    NgChartsModule
  ]
})
export class ClerkModule { }
