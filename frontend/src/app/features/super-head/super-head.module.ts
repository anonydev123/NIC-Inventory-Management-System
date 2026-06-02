import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDialogModule } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { SharedModule } from '../shared/shared.module';
import { AvailableItemsComponent } from './inventory/available-items/available-items.component';
import { UserListComponent } from './users/user-list/user-list.component';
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
        path: 'inventory/available',
        component: AvailableItemsComponent
      },
      {
        path: 'users',
        component: UserListComponent
      },
      {
        path: 'staff',
        loadChildren: () => import('./staff-directory/staff-directory.module').then(m => m.StaffDirectoryModule)
      }
    ]
  }
];

@NgModule({
  declarations: [
    AvailableItemsComponent,
    UserListComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    FormsModule,
    MatSlideToggleModule,
    MatTabsModule,
    MatDialogModule,
    MatInputModule,
    RouterModule.forChild(routes)
  ]
})
export class SuperHeadModule { }
