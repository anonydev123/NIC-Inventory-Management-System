import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private router: Router,
    private toastr: ToastrService
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        // Don't show error toast for login failures - handled in login component
        if (req.url.includes('/auth/login/')) {
          return throwError(() => error);
        }

        if (error.status === 401) {
          // Don't redirect if already on login page
          if (!this.router.url.includes('/login')) {
            this.router.navigate(['/login']);
            this.toastr.error('Session expired. Please login again.', 'Unauthorized');
          }
        } else if (error.status === 403) {
          this.toastr.error('You do not have permission to perform this action.', 'Access Denied');
        } else if (error.status >= 500) {
          this.toastr.error('Server error. Please try again later.', 'Server Error');
        } else if (error.status === 400) {
          // Validation errors
          const errorMessage = error.error?.error || error.error?.message || 'Invalid request. Please check your input.';
          this.toastr.error(errorMessage, 'Validation Error');
        } else if (error.status === 404) {
          this.toastr.error('The requested resource was not found.', 'Not Found');
        } else if (error.error?.error) {
          // General error message from backend
          this.toastr.error(error.error.error, 'Error');
        } else if (error.message) {
          this.toastr.error(error.message, 'Error');
        }

        return throwError(() => error);
      })
    );
  }
}
