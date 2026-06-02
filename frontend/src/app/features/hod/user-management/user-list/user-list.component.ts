import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService, UserRole } from '../../../../core/services/auth.service';
import { User } from '../../../../core/models/user.model';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss']
})
export class UserListComponent implements OnInit {
  users: User[] = [];
  isLoading = false;
  isCreating = false;
  userForm: FormGroup;
  displayedColumns: string[] = ['name', 'email', 'role', 'status'];
  
  roles = [
    { value: UserRole.WORKER, label: 'Employee' },
    { value: UserRole.CLERK, label: 'Inventory Manager' }
  ];

  constructor(
    private authService: AuthService,
    private toastr: ToastrService,
    private fb: FormBuilder
  ) {
    this.userForm = this.fb.group({
      full_name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      role: [UserRole.WORKER, Validators.required],
      password: ['123456', [Validators.required, Validators.minLength(6)]] // Default password
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.authService.getAdminUsers().subscribe({
      next: (res: any) => {
        // Handle paginated (results: []) or non-paginated ([]) response
        this.users = Array.isArray(res) ? res : (res.results || []);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading users:', err);
        this.toastr.error('Failed to load staff list');
        this.isLoading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.invalid) return;

    this.isCreating = true;
    const formData = this.userForm.value;
    
    // Process full_name into first and last name for the backend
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
        this.userForm.reset({
          role: UserRole.WORKER,
          password: '123456'
        });
        this.isCreating = false;
        this.loadUsers();
      },
      error: (err) => {
        this.toastr.error(err.error?.error || 'Failed to create user');
        this.isCreating = false;
      }
    });
  }
}
