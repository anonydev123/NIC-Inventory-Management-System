import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-inventory-view',
  templateUrl: './inventory-view.component.html',
  styleUrls: ['./inventory-view.component.scss']
})
export class InventoryViewComponent implements OnInit {
  currentUser: User | null = null;
  pageTitle = 'Department Inventory';

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (this.currentUser) {
      const isSuperuser = this.currentUser.is_superuser;
      const isAdmin = this.currentUser.role?.toUpperCase() === 'ADMIN';
      
      if (isSuperuser || isAdmin) {
        this.pageTitle = 'Warehouse Inventory (Global View)';
      }
    }
  }
}
