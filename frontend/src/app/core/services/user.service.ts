import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getUsers(params?: any): Observable<any> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get<any>(`${this.apiUrl}/auth/users/`, { params: httpParams });
  }

  createUser(userData: any): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/auth/users/`, userData);
  }

  updateUser(userId: number, userData: any): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/auth/users/${userId}/`, userData);
  }

  patchUser(userId: number, userData: any): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/auth/users/${userId}/`, userData);
  }

  toggleUserStatus(userId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/users/${userId}/toggle_status/`, {});
  }

  removeUser(userId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/auth/users/${userId}/remove/`);
  }

  changePassword(oldPassword: string, newPassword: string, confirmPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/change-password/`, {
      old_password: oldPassword,
      new_password: newPassword
    });
  }
}
