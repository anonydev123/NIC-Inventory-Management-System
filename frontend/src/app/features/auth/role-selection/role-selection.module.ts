import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RoleSelectionComponent } from './role-selection.component';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [RoleSelectionComponent],
  imports: [
    CommonModule,
    SharedModule,
    RouterModule.forChild([
      { path: '', component: RoleSelectionComponent }
    ])
  ]
})
export class RoleSelectionModule { }
