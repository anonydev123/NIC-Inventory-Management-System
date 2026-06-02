import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../../core/services/user.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss']
})
export class UserListComponent implements OnInit {
  users: any[] = [];
  isLoading = true;
  displayedColumns: string[] = ['fullName', 'username', 'email', 'role', 'dateJoined'];

  constructor(
    private userService: UserService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.userService.getUsers().subscribe({
      next: (response) => {
        this.users = response.results || response;
        this.isLoading = false;
      },
      error: (error) => {
        this.toastr.error('Failed to load users');
        this.isLoading = false;
        console.error('Error loading users:', error);
      }
    });
  }

  getRoleLabel(role: string): string {
    const roles: { [key: string]: string } = {
      'SUPER_HEAD': 'Super Head',
      'HOD': 'Head of Department',
      'CLERK': 'Inventory Manager',
      'WORKER': 'Employee'
    };
    return roles[role] || role;
  }
}
