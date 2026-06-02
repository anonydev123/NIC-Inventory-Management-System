import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService, UserRole } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models/user.model';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-user-management',
  templateUrl: './user-management.component.html',
  styleUrls: ['./user-management.component.scss']
})
export class UserManagementComponent implements OnInit {
  users: User[] = [];
  pendingUsers: User[] = [];
  isLoading = false;
  isCreating = false;
  userForm: FormGroup;
  
  displayedColumns: string[] = ['name', 'email', 'role', 'status', 'actions'];
  roles = [
    { value: UserRole.WORKER, label: 'Employee' },
    { value: UserRole.CLERK, label: 'Inventory Manager' }
  ];

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private toastr: ToastrService,
    private fb: FormBuilder
  ) {
    this.userForm = this.fb.group({
      full_name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      role: [UserRole.WORKER, Validators.required],
      password: ['123456', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    const role = user?.role?.toUpperCase();
    
    // Strict Guard: Only HOD, Admin, or Super Head can access this page
    if (role && ['HOD', 'ADMIN', 'SUPER_HEAD'].includes(role)) {
      this.loadUsers();
      this.loadPendingUsers();
    } else {
      this.toastr.error('Unauthorized access to User Management');
      this.isLoading = false;
    }
  }

  loadUsers(): void {
    this.isLoading = true;
    this.authService.getAdminUsers().subscribe({
      next: (res: any) => {
        // Handle both paginated (results: []) and non-paginated ([]) responses
        this.users = Array.isArray(res) ? res : (res.results || []);
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Error loading users:', err);
        this.toastr.error('Failed to load staff list');
        this.isLoading = false;
      }
    });
  }

  loadPendingUsers(): void {
    this.authService.getPendingUsers().subscribe({
      next: (res: any) => {
        this.pendingUsers = Array.isArray(res) ? res : (res.results || []);
      },
      error: (err: any) => console.error('Error loading pending users', err)
    });
  }

  onSubmit(): void {
    if (this.userForm.invalid) return;

    this.isCreating = true;
    const formData = this.userForm.value;
    const nameParts = formData.full_name.split(' ');
    
    const userData = {
      first_name: nameParts[0],
      last_name: nameParts.slice(1).join(' '),
      email: formData.email,
      role: formData.role,
      password: formData.password
    };

    this.authService.createAdminUser(userData).subscribe({
      next: () => {
        this.toastr.success('User created successfully');
        this.userForm.reset({ role: UserRole.WORKER, password: '123456' });
        this.isCreating = false;
        this.loadUsers();
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Failed to create user');
        this.isCreating = false;
      }
    });
  }

  approveUser(userId: number): void {
    this.isLoading = true;
    this.authService.approveUser(userId).subscribe({
      next: () => {
        this.toastr.success('User approved');
        this.loadPendingUsers();
        this.loadUsers();
        this.isLoading = false;
      },
      error: (err: any) => {
        this.toastr.error('Approval failed');
        this.isLoading = false;
      }
    });
  }

  editUser(user: User): void {
    const newName = prompt('Enter new full name:', `${user.first_name} ${user.last_name}`);
    if (newName === null) return;

    const roleOptions = this.roles.map(r => r.value).join(', ');
    const newRole = prompt(`Enter new role (${roleOptions}):`, user.role);
    if (newRole === null) return;

    if (!this.roles.find(r => r.value === newRole)) {
      this.toastr.error('Invalid role selected');
      return;
    }

    const nameParts = newName.trim().split(' ');
    const userData = {
      first_name: nameParts[0],
      last_name: nameParts.slice(1).join(' '),
      role: newRole
    };

    this.isLoading = true;
    this.userService.updateUser(user.id, userData).subscribe({
      next: () => {
        this.toastr.success('User updated successfully');
        this.loadUsers();
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Failed to update user');
        this.isLoading = false;
      }
    });
  }

  toggleUserStatus(userId: number): void {
    this.isLoading = true;
    this.userService.toggleUserStatus(userId).subscribe({
      next: (res: any) => {
        this.toastr.success(res.message);
        this.loadUsers();
      },
      error: (err: any) => {
        this.toastr.error(err.error?.error || 'Failed to toggle status');
        this.isLoading = false;
      }
    });
  }
}
