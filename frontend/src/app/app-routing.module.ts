import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { RoleGuard } from './core/guards/role.guard';
import { DashboardLayoutComponent } from './core/layout/dashboard-layout/dashboard-layout.component';

const routes: Routes = [
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },
  {
    path: 'home',
    loadChildren: () => import('./features/home/home.module').then(m => m.HomeModule)
  },
  {
    path: 'login',
    loadChildren: () => import('./features/auth/login/login.module').then(m => m.LoginModule)
  },
  {
    path: 'signup',
    loadChildren: () => import('./features/auth/signup/signup.module').then(m => m.SignupModule)
  },
  {
    path: 'auth/change-password',
    canActivate: [AuthGuard],
    loadChildren: () => import('./features/auth/change-password/change-password.module').then(m => m.ChangePasswordModule)
  },
  {
    path: 'worker-dashboard',
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'WORKER' },
    loadChildren: () => import('./features/worker/worker.module').then(m => m.WorkerModule)
  },
  {
    path: 'clerk-dashboard',
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'CLERK' },
    loadChildren: () => import('./features/clerk/clerk.module').then(m => m.ClerkModule)
  },
  {
    path: 'hod-dashboard',
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'HOD' },
    loadChildren: () => import('./features/hod/hod.module').then(m => m.HodModule)
  },
  {
    path: 'super-head-dashboard',
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'SUPER_HEAD' },
    loadChildren: () => import('./features/super-head/super-head.module').then(m => m.SuperHeadModule)
  },
  {
    path: 'requests',
    canActivate: [AuthGuard],
    component: DashboardLayoutComponent,
    children: [
      {
        path: '',
        loadChildren: () => import('./features/requests/requests.module').then(m => m.RequestsModule)
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
