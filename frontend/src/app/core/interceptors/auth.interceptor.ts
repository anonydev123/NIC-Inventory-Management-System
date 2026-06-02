import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // 1. Skip login, signup, and public department requests
    if (request.url.includes('/auth/login') || 
        request.url.includes('/auth/signup') || 
        request.url.includes('/auth/register') ||
        request.url.includes('/departments/')) {
      return next.handle(request);
    }

    // 2. Pull the token from localStorage ('access_token')
    const token = localStorage.getItem('access_token');
    
    if (token) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(request);
  }
}
