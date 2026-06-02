import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, UserRole } from '../../../core/services/auth.service';
import { Department } from '../../../core/models/user.model';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent implements OnInit {
  signupForm: FormGroup;
  isLoading = false;
  departments: Department[] = [];
  UserRole = UserRole;
  
  roles = [
    { value: UserRole.WORKER, label: 'Employee' },
    { value: UserRole.CLERK, label: 'Inventory Manager' },
    { value: UserRole.HOD, label: 'HOD/Super Head' }
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toastr: ToastrService
  ) {
    this.signupForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      full_name: ['', [Validators.required]],
      role: ['', [Validators.required]],
      department_id: [null],
      new_department_name: [''],
      new_department_code: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirm_password: ['', [Validators.required]]
    }, { validator: this.passwordMatchValidator });

    // Handle conditional validation based on role
    this.signupForm.get('role')?.valueChanges.subscribe(role => {
      this.updateDepartmentValidators(role);
    });
  }

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.authService.getDepartments().subscribe({
      next: (response: any) => {
        // Unwrap the results array from the paginated response
        this.departments = response.results ? response.results : response;
        console.log('Departments successfully loaded:', this.departments);
        
        if (this.departments.length === 0) {
          this.toastr.info('No existing departments found. You can create one by selecting the HOD role.');
        }
      },
      error: (err) => {
        console.error('Failed to load departments', err);
        this.toastr.error('Unable to load department list. If this is a new system, please contact the administrator to create the first department.');
      }
    });
  }

  updateDepartmentValidators(role: UserRole): void {
    const deptId = this.signupForm.get('department_id');
    const newDeptName = this.signupForm.get('new_department_name');
    const newDeptCode = this.signupForm.get('new_department_code');

    if (role === UserRole.HOD) {
      newDeptName?.setValidators([Validators.required]);
      newDeptCode?.setValidators([Validators.required]);
      deptId?.clearValidators();
    } else {
      deptId?.setValidators([Validators.required]);
      newDeptName?.clearValidators();
      newDeptCode?.clearValidators();
    }
    
    newDeptName?.updateValueAndValidity();
    newDeptCode?.updateValueAndValidity();
    deptId?.updateValueAndValidity();
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirm_password')?.value
      ? null : { 'mismatch': true };
  }

  onSubmit(): void {
    if (this.signupForm.valid) {
      this.isLoading = true;
      const { confirm_password, ...formValue } = this.signupForm.value;
      
      // Construct payload with correct backend keys
      const userData: any = {
        username: formValue.username,
        email: formValue.email,
        full_name: formValue.full_name,
        role: formValue.role,
        password: formValue.password
      };

      if (formValue.role === UserRole.HOD) {
        userData.new_department_name = formValue.new_department_name;
        userData.new_department_code = formValue.new_department_code;
      } else {
        userData.department_id = formValue.department_id;
      }
      
      this.authService.register(userData).subscribe({
        next: (res) => {
          this.toastr.success('Registration successful! Please login.');
          this.router.navigate(['/login']);
        },
        error: (err) => {
          this.toastr.error(err.error?.message || 'Registration failed. Please try again.');
          this.isLoading = false;
        }
      });
    }
  }
}
