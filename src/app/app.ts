import { Component, inject, effect, signal, PLATFORM_ID } from '@angular/core';
import { RouterOutlet, RouterModule, Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './services/auth.service';
import { NEIGHBORHOOD_NAMES, findNearestNeighborhood } from './constants/neighborhoods';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterModule, CommonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  auth = inject(AuthService);
  private router = inject(Router);
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  private snackBar = inject(MatSnackBar);
  profileOpen = false;
  private onboardingChecked = false;

  // --- Neighborhood Selection ---
  showNeighborhoodPicker = signal(false);
  neighborhoods = NEIGHBORHOOD_NAMES;
  selectedNeighborhood = signal('');

  constructor() {}

  skipNeighborhood() {
    this.showNeighborhoodPicker.set(false);
  }

  haptic() {
    if ('vibrate' in navigator) navigator.vibrate(10);
  }
}
