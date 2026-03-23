import { Component, inject, signal, OnInit, OnDestroy, PLATFORM_ID } from '@angular/core';

import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { Favor } from '../../models/favor.model';
import { NEIGHBORHOODS } from '../../constants/neighborhoods';
import { CATEGORY_EMOJI_MAP } from '../../constants/categories';

const STATUS_COLORS: Record<string, string> = {
  'Open': '#10b981',
  'Claimed': '#3b82f6',
  'Check-in': '#f97316',
};

@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
      <div class="flex justify-between items-center mb-4">
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-slate-900">Map View</h1>
          <p class="text-slate-500 mt-1">Favors near you in Fayetteville</p>
        </div>
        <div class="flex items-center gap-3 text-sm">
          <span class="flex items-center gap-1"><span class="w-3 h-3 rounded-full bg-emerald-500"></span> Open</span>
          <span class="flex items-center gap-1"><span class="w-3 h-3 rounded-full bg-blue-500"></span> Claimed</span>
        </div>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative">
        <div id="map" class="h-[calc(100dvh-14rem)] min-h-[300px] w-full"></div>
        @if (noFavors()) {
          <div class="absolute inset-0 flex items-center justify-center bg-white/80 z-[1000]">
            <div class="text-center p-8">
              <mat-icon class="text-slate-300 text-5xl h-12 w-12 mb-3">explore_off</mat-icon>
              <h3 class="text-lg font-semibold text-slate-700">No favors nearby</h3>
              <p class="text-sm text-slate-500 mt-1">Check back later or post a favor yourself.</p>
            </div>
          </div>
        }
      </div>

      @if (selectedFavor()) {
        <div class="mt-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <div class="flex justify-between items-start">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <span class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  {{ selectedFavor()!.status }}
                </span>
                <span class="text-xs text-slate-400">{{ selectedFavor()!.category }}</span>
              </div>
              <h3 class="text-xl font-semibold text-slate-900">{{ selectedFavor()!.title }}</h3>
              <p class="text-sm text-slate-600 mt-1">{{ selectedFavor()!.description }}</p>
            </div>
            <span class="text-2xl font-bold text-slate-900">\${{ selectedFavor()!.pay }}</span>
          </div>
          <div class="flex gap-2 mt-4">
            <a [routerLink]="['/favor', selectedFavor()!.id]"
              class="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors">
              <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">visibility</mat-icon>
              View Details
            </a>
            @if (selectedFavor()!.status === 'Open') {
              <button (click)="claimFavor(selectedFavor()!.id)"
                class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors">
                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">handshake</mat-icon>
                Claim
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host ::ng-deep .leaflet-popup-content-wrapper {
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
    }
  `]
})
export class MapViewComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private snackBar = inject(MatSnackBar);
  private map: any;
  private L: any;

  selectedFavor = signal<Favor | null>(null);
  noFavors = signal(false);

  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadLeaflet();
  }

  ngOnDestroy() {
    this.map?.remove();
  }

  private async loadLeaflet() {
    // Build-time imports via npm packages
    const leaflet = await import('leaflet');
    this.L = leaflet.default || leaflet;
    // Import marker cluster plugin
    await import('leaflet.markercluster');
    // CSS is loaded globally via index.html
    this.initMap();
  }

  private initMap() {
    const L = this.L;
    const center: [number, number] = [35.0527, -78.8784];
    this.map = L.map('map').setView(center, 12);

    L.tileLayer('/api/tiles/{z}/{x}/{y}', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
      maxZoom: 19,
    }).addTo(this.map);

    // Fix tile rendering when container size isn't finalized on init
    setTimeout(() => this.map.invalidateSize(), 200);

    // Load favors and place markers in a cluster group
    this.api.getFavors(this.auth.user()?.uid || '').subscribe((data) => {
      if (data.available.length === 0) {
        this.noFavors.set(true);
      }

      const clusterGroup = this.L.markerClusterGroup({
        maxClusterRadius: 50,
        spiderfyOnMaxZoom: true,
        spiderfyDistanceMultiplier: 1.5,
        zoomToBoundsOnClick: true,
        showCoverageOnHover: false,
        iconCreateFunction: (cluster: any) => {
          const count = cluster.getChildCount();
          return this.L.divIcon({
            html: `<div style="width:36px;height:36px;border-radius:50%;background:#065f46;color:white;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);">${count}</div>`,
            className: 'custom-cluster',
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          });
        },
      });

      for (const favor of data.available) {
        const coords = NEIGHBORHOODS[favor.location] || center;
        const emoji = CATEGORY_EMOJI_MAP[favor.category] || '📌';
        const color = STATUS_COLORS[favor.status] || '#10b981';

        // Use stable server-provided jitter to prevent high CPU repaints
        const offset = (favor as any).jitterOffset || [0, 0];
        const jitteredCoords: [number, number] = [coords[0] + offset[0], coords[1] + offset[1]];

        const icon = L.divIcon({
          className: 'custom-marker',
          html: `<div style="display:flex;align-items:center;gap:2px;background:white;border:2px solid ${color};border-radius:20px;padding:2px 8px 2px 4px;box-shadow:0 2px 8px rgba(0,0,0,0.2);cursor:pointer;white-space:nowrap;font-size:13px;">
            <span style="font-size:16px;">${emoji}</span>
            <span style="font-weight:700;color:#1e293b;">$${favor.pay}</span>
          </div>`,
          iconSize: [60, 28],
          iconAnchor: [30, 14],
        });

        const marker = L.marker(jitteredCoords, { icon });
        marker.bindPopup(`
          <div style="min-width:160px;">
            <strong style="font-size:14px;">${emoji} ${favor.title}</strong><br>
            <span style="color:#666;">${favor.location}</span><br>
            <strong style="font-size:16px;color:#10b981;">$${favor.pay}</strong>
          </div>
        `);

        marker.on('click', () => this.selectedFavor.set(favor));
        clusterGroup.addLayer(marker);
      }

      this.map.addLayer(clusterGroup);
    });
  }

  claimFavor(favorId: string) {
    if (!this.auth.requireAuthAndOnboarding()) return;
    this.api.updateFavorStatus(favorId, 'Claimed', this.auth.user()?.uid || '').subscribe({
      next: () => {
        this.snackBar.open('Task claimed! 🎉', 'My Tasks', { duration: 4000 });
        this.selectedFavor.set(null);
      }
    });
  }
}
