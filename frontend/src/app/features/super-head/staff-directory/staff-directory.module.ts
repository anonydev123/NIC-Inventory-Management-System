import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared.module';
import { StaffDirectoryComponent } from './staff-directory.component';

@NgModule({
  declarations: [StaffDirectoryComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    RouterModule.forChild([
      { path: '', component: StaffDirectoryComponent }
    ])
  ]
})
export class StaffDirectoryModule { }

