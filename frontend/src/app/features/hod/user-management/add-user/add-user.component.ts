import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, UserRole } from '../../../../core/services/auth.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-add-user',
  templateUrl: './add-user.component.html',
  styleUrls: ['./add-user.component.scss']
})
export class AddUserComponent implements OnInit {
  userForm: FormGroup;
  isLoading = false;
  roles = [
    { value: UserRole.WORKER, label: 'Employee' },
    { value: UserRole.CLERK, label: 'Inventory Manager' },
    { value: UserRole.HOD, label: 'HOD' },
    { value: UserRole.SUPER_HEAD, label: 'Super Head' }
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toastr: ToastrService
  ) {
    this.userForm = this.fb.group({
      full_name: ['', Validators.required],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      role: [UserRole.WORKER, Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {}

  onSubmit(): void {
    if (this.userForm.invalid) return;
    this.isLoading = true;
    
    // For HOD addition, we want them instantly active
    // We'll need to update the backend serializer/view or handle it here
    const userData = {
      ...this.userForm.value,
      is_active: true // Backend needs to respect this for HODs
    };

    this.authService.register(userData).subscribe({
      next: () => {
        this.toastr.success('User created successfully and is now active');
        this.router.navigate(['/hod/users']);
      },
      error: (err) => {
        this.toastr.error(err.error?.error || 'Failed to create user');
        this.isLoading = false;
      }
    });
  }
}
