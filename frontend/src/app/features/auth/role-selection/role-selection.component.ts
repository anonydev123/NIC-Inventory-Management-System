import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { UserRole } from '../../../core/services/auth.service';

@Component({
  selector: 'app-role-selection',
  templateUrl: './role-selection.component.html',
  styleUrls: ['./role-selection.component.scss']
})
export class RoleSelectionComponent {
  roles = [
    {
      role: UserRole.WORKER,
      title: 'Employee',
      description: 'Create and track inventory requests',
      icon: 'work',
      color: '#2196F3'
    },
    {
      role: UserRole.CLERK,
      title: 'Inventory Manager',
      description: 'Manage inventory and approve requests',
      icon: 'inventory',
      color: '#4CAF50'
    },
    {
      role: UserRole.HOD,
      title: 'Head of Department',
      description: 'Review and approve department requests',
      icon: 'supervisor_account',
      color: '#FF9800'
    },
    {
      role: UserRole.SUPER_HEAD,
      title: 'Super Head',
      description: 'Complete system oversight and reports',
      icon: 'admin_panel_settings',
      color: '#9C27B0'
    }
  ];

  constructor(private router: Router) {}

  selectRole(role: UserRole): void {
    localStorage.setItem('selectedRole', role);
    this.router.navigate(['/login'], { queryParams: { role } });
  }
}
