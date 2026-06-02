import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent {
  currentYear = new Date().getFullYear();

  constructor() {}

  isLogoAvailable(): boolean {
    // Check if logo exists - you can enhance this
    return true;
  }
}
