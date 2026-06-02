import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { User } from '../../../core/models/user.model';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-staff-directory',
  templateUrl: './staff-directory.component.html',
  styleUrls: ['./staff-directory.component.scss']
})
export class StaffDirectoryComponent implements OnInit {
  createUserForm: FormGroup;
  displayedColumns: string[] = ['username', 'email', 'role', 'department', 'employee_id', 'is_active', 'actions'];
  dataSource = new MatTableDataSource<User>([]);
  isLoadingUsers = false;
  isCreatingUser = false;
  isRevoking = false;
  searchTerm = '';
  selectedUser: User | null = null;

  roles = [
    { value: 'WORKER', label: 'Employee' },
    { value: 'CLERK', label: 'Inventory Manager' },
    { value: 'HOD', label: 'Head of Department' },
    { value: 'SUPER_HEAD', label: 'Super Head' }
  ];

  @ViewChild('confirmDialog') confirmDialog!: TemplateRef<any>;

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private dialog: MatDialog,
    private toastr: ToastrService
  ) {
    this.createUserForm = this.fb.group({
      employee_id: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      role: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoadingUsers = true;
    this.userService.getUsers().subscribe({
      next: response => {
        const results = response.results || response;
        this.dataSource.data = results;
        this.isLoadingUsers = false;
      },
      error: error => {
        this.isLoadingUsers = false;
        this.toastr.error(error.error?.error || 'Failed to load users.');
      }
    });
  }

  applyFilter(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.dataSource.filter = value.trim().toLowerCase();
  }

  onCreateUser(): void {
    if (this.createUserForm.invalid) {
      this.createUserForm.markAllAsTouched();
      return;
    }

    this.isCreatingUser = true;
    const formValue = this.createUserForm.value;

    const payload = {
      employee_id: formValue.employee_id,
      email: formValue.email,
      role: formValue.role,
      password: formValue.password
    };

    this.userService.createUser(payload).subscribe({
      next: user => {
        this.isCreatingUser = false;
        this.toastr.success('User created successfully.');
        this.createUserForm.reset();
        this.loadUsers();
      },
      error: error => {
        this.isCreatingUser = false;
        this.toastr.error(error.error?.error || 'Failed to create user.');
      }
    });
  }

  openRevokeDialog(user: User): void {
    this.selectedUser = user;
    this.dialog.open(this.confirmDialog);
  }

  revokeSelectedUser(): void {
    if (!this.selectedUser) {
      return;
    }

    this.isRevoking = true;
    this.userService.removeUser(this.selectedUser.id).subscribe({
      next: () => {
        this.isRevoking = false;
        this.dialog.closeAll();
        this.toastr.success('User access revoked successfully.');
        this.selectedUser = null;
        this.loadUsers();
      },
      error: error => {
        this.isRevoking = false;
        this.dialog.closeAll();
        this.toastr.error(error.error?.error || 'Failed to revoke user access.');
      }
    });
  }

  closeDialog(): void {
    this.dialog.closeAll();
    this.selectedUser = null;
  }
}

