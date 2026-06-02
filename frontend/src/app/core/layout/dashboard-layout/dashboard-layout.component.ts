import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { MatSidenav } from '@angular/material/sidenav';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Observable } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

interface MenuItem {
  label: string;
  link: string;
  icon: string;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

@Component({
  selector: 'app-dashboard-layout',
  templateUrl: './dashboard-layout.component.html',
  styleUrls: ['./dashboard-layout.component.scss']
})
export class DashboardLayoutComponent implements OnInit {
  @Input() title: string = '';
  @ViewChild('drawer') drawer!: MatSidenav;

  isHandset$!: Observable<boolean>;

  menuSections: MenuSection[] = [];
  userRole: string = '';
  userName: string = '';

  constructor(
    private breakpointObserver: BreakpointObserver,
    private authService: AuthService,
    private router: Router
  ) {
    this.isHandset$ = this.breakpointObserver.observe(Breakpoints.Handset)
      .pipe(
        map((result: any) => result.matches),
        shareReplay()
      );
  }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.userRole = user.role;
        this.userName = user.full_name || user.first_name || user.username;
        this.title = this.title || this.getRoleTitle(user.role);
        this.generateMenuSections(user.role);
      } else {
        this.userRole = '';
        this.userName = '';
        this.menuSections = [];
      }
    });
  }

  getRoleTitle(role: string): string {
    const titles: { [key: string]: string } = {
      'SUPER_HEAD': 'Super Head',
      'HOD': 'Head of Department',
      'CLERK': 'Inventory Manager',
      'WORKER': 'Employee'
    };
    return titles[role] || 'Dashboard';
  }

  generateMenuSections(role: string): void {
    if (role === 'CLERK') {
      this.menuSections = [
        {
          title: 'Inventory Management',
          items: [
            { label: 'Home (Dashboard)', link: '/clerk-dashboard/dashboard', icon: 'dashboard' },
            { label: 'Add New Items', link: '/clerk-dashboard/add-items', icon: 'add_box' },
            { label: 'Update Existing Stock', link: '/clerk-dashboard/update-stock', icon: 'update' },
            { label: 'Track My Additions', link: '/clerk-dashboard/track-additions', icon: 'list_alt' },
            { label: 'Master Data', link: '/clerk-dashboard/master-data', icon: 'settings_suggest' },
            { label: 'Receive Items', link: '/clerk-dashboard/receive', icon: 'add_circle' },
            { label: 'Verify Returns', link: '/clerk-dashboard/verify-returns', icon: 'keyboard_return' }
          ]
        },
        {
          title: 'Pending Verifications',
          items: [
            { label: 'Pending Requests', link: '/clerk-dashboard/pending-requests', icon: 'assignment_late' },
            { label: 'On Hold Requisitions', link: '/clerk-dashboard/on-hold-requests', icon: 'pause_circle_outline' },
            { label: 'Employee Applications', link: '/clerk-dashboard/worker-applications', icon: 'visibility' }
          ]
        },
        {
          title: 'Final Issuance',
          items: [
            { label: 'Ready to Issue', link: '/clerk-dashboard/issue', icon: 'assignment_turned_in' }
          ]
        },
        {
          title: 'Analytics',
          items: [
            { label: 'Reports & Statistics', link: '/clerk-dashboard/reports', icon: 'analytics' }
          ]
        },
        {
          title: 'Account',
          items: [
            { label: 'Change Password', link: '/auth/change-password', icon: 'vpn_key' }
          ]
        }
      ];
    } else if (role === 'HOD' || role === 'SUPER_HEAD' || role === 'ADMIN') {
      this.menuSections = [
        {
          title: 'Administration',
          items: [
            { label: 'Dashboard', link: '/hod-dashboard/dashboard', icon: 'dashboard' },
            { label: 'Employee Requests', link: '/hod-dashboard/requests', icon: 'assignment' },
            { label: 'Stock Additions', link: '/hod-dashboard/stock', icon: 'add_shopping_cart' },
            { label: 'Inventory View', link: '/hod-dashboard/inventory', icon: 'inventory_2' },
            { label: 'User Management', link: '/hod-dashboard/users', icon: 'people' },
            { label: 'Employee Applications', link: '/hod-dashboard/worker-applications', icon: 'visibility' },
            { label: 'Statistics', link: '/hod-dashboard/stats', icon: 'analytics' }
          ]
        }
      ];
    } else {
      // Worker Role
      this.menuSections = [
        {
          title: 'Menu',
          items: [
            { label: 'Dashboard', link: '/worker-dashboard/dashboard', icon: 'dashboard' },
            { label: 'Requisition for New Items', link: '/requests/create', icon: 'add_shopping_cart' },
            { label: 'My Requests', link: '/requests', icon: 'history' },
            { label: 'All Applications', link: '/requests/all-applications', icon: 'archive' }
          ]
        },
        {
          title: 'Account',
          items: [
            { label: 'Change Password', link: '/auth/change-password', icon: 'vpn_key' }
          ]
        }
      ];
    }
  }

  getDashboardLink(role: string): string {
    switch (role) {
      case 'WORKER': return '/worker/dashboard';
      case 'HOD': return '/hod/dashboard';
      case 'SUPER_HEAD': return '/super-head/dashboard';
      default: return '/home';
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
