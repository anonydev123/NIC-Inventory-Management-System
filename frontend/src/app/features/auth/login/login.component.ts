import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService, UserRole } from '../../../core/services/auth.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  selectedRole: UserRole | null = null;
  roles = UserRole;
  roleOptions = Object.values(UserRole);
  isLoading = false;
  hidePassword = true;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
      rememberMe: [false]
    });
  }

  ngOnInit(): void {}

  onSubmit(): void {
    if (this.loginForm.valid) {
      this.isLoading = true;
      const { username, password } = this.loginForm.value;

      this.authService.login(username, password).subscribe({
        next: (response) => {
          this.isLoading = false;
          const user = response.user;
          this.toastr.success(`Welcome, ${user.first_name || user.username}!`);
          
          // Redirect based on role
          const roleRoutes: { [key: string]: string } = {
            'WORKER': '/worker-dashboard',
            'CLERK': '/clerk-dashboard',
            'HOD': '/hod-dashboard',
            'SUPER_HEAD': '/hod-dashboard' // Redirect both to /hod-dashboard as requested
          };
          
          const targetRoute = roleRoutes[user.role] || '/';
          this.router.navigate([targetRoute]);
        },
        error: (error) => {
          this.isLoading = false;
          this.toastr.error(error.error?.error || 'Login failed. Please check your credentials.');
        }
      });
    }
  }

  getRoleTitle(role?: string): string {
    const targetRole = role || this.selectedRole || '';
    const roleTitles: { [key: string]: string } = {
      'WORKER': 'Employee',
      'CLERK': 'Inventory Manager',
      'HOD': 'Head of Department',
      'SUPER_HEAD': 'Super Head'
    };
    return roleTitles[targetRole] || targetRole;
  }
}
