import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { SharedModule } from '../shared/shared.module';
import { RequestItemsComponent } from './request-items/request-items.component';
import { MyRequestsComponent } from './my-requests/my-requests.component';
import { AllApplicationsComponent } from './all-applications/all-applications.component';
import { CreateApplicationComponent } from './create-application/create-application.component';
import { DashboardLayoutComponent } from '../../core/layout/dashboard-layout/dashboard-layout.component';

const routes: Routes = [
  { path: '', component: MyRequestsComponent },
  { path: 'all-applications', component: AllApplicationsComponent },
  { path: 'request-items', component: RequestItemsComponent },
  { path: 'create', component: CreateApplicationComponent }
];

@NgModule({
  declarations: [
    RequestItemsComponent,
    MyRequestsComponent,
    AllApplicationsComponent,
    CreateApplicationComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forChild(routes)
  ]
})
export class RequestsModule { }
