import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { RequestItemComponent } from './request-item/request-item.component';
import { ReactiveFormsModule } from '@angular/forms';
import { DashboardLayoutComponent } from '../../core/layout/dashboard-layout/dashboard-layout.component';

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
        path: 'request-items',
        component: RequestItemComponent
      },
      {
        path: 'my-requests',
        loadChildren: () => import('../requests/requests.module').then(m => m.RequestsModule)
      }
    ]
  }
];

@NgModule({
  declarations: [RequestItemComponent],
  imports: [
    CommonModule,
    SharedModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes)
  ]
})
export class WorkerModule { }
