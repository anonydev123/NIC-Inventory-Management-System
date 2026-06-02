import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss']
})
export class ChangePasswordComponent {
  form: FormGroup;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private toastr: ToastrService
  ) {
    this.form = this.fb.group({
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmNewPassword: ['', [Validators.required]]
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const oldPassword = this.form.value.oldPassword;
    const newPassword = this.form.value.newPassword;
    const confirmNewPassword = this.form.value.confirmNewPassword;

    if (newPassword !== confirmNewPassword) {
      this.toastr.error('New passwords do not match.');
      return;
    }

    this.isLoading = true;
    this.userService.changePassword(oldPassword, newPassword, confirmNewPassword).subscribe({
      next: () => {
        this.isLoading = false;
        this.toastr.success('Password changed successfully.');
        this.form.reset();
      },
      error: error => {
        this.isLoading = false;
        this.toastr.error(error.error?.error || 'Failed to change password.');
      }
    });
  }
}

