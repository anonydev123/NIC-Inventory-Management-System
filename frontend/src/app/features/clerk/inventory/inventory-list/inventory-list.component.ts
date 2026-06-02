import { Component } from '@angular/core';

@Component({
  selector: 'app-clerk-inventory-list',
  template: `
    <app-dashboard-layout title="Inventory Management">
      <div class="container">
        <div class="header">
          <h2>Inventory List</h2>
          <button mat-raised-button color="primary" routerLink="/clerk/add-item">
            <mat-icon>add</mat-icon> Add New Item / Stock
          </button>
        </div>
        <mat-card>
            <app-inventory-table [editable]="true"></app-inventory-table>
        </mat-card>
      </div>
    </app-dashboard-layout>
  `,
  styles: [`
    .container { padding: 20px; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    h2 { margin: 0; }
  `]
})
export class ClerkInventoryListComponent {}
