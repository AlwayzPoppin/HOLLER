import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../services/api.service';

interface ProProfile {
  id: string;
  name: string;
  profession: string;
  bio: string;
  neighborhood: string;
  rating: number;
  baseRate: number;
  certificationUrl?: string;
  completedJobs: number;
  isFounderVerified?: boolean;
  emailVerified?: boolean;
  phoneNumber?: string;
  trustTags?: Record<string, number>;
}

@Component({
  selector: 'app-pro-profile',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  template: `
    <div class="max-w-2xl mx-auto p-4 sm:p-6">
      @if (loading()) {
        <div class="flex justify-center p-12">
          <mat-icon class="animate-spin text-slate-400">refresh</mat-icon>
        </div>
      } @else if (pro(); as p) {
        <!-- Back -->
        <div class="mb-6 flex items-center gap-3">
          <a routerLink="/" class="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-500">
            <mat-icon>arrow_back</mat-icon>
          </a>
          <span class="text-sm text-slate-400">Professional Profile</span>
        </div>

        <!-- Hero Card -->
        <div class="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-6 sm:p-8 text-white mb-6 shadow-lg">
          <div class="flex items-start gap-4">
            <div class="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-bold backdrop-blur-sm">
              {{ p.name[0] }}
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
                <h1 class="text-2xl font-bold">{{ p.name }}</h1>
              </div>
              
              <!-- Badge Row -->
              <div class="flex flex-wrap gap-2 mb-3">
                @if (p.isFounderVerified) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-amber-400 text-amber-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-amber-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">verified</mat-icon>
                    Founder Verified
                  </span>
                }
                @if (p.completedJobs >= 3) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-emerald-400 text-emerald-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-emerald-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">stars</mat-icon>
                    Trusted Helper
                  </span>
                }
                @if (p.phoneNumber) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-blue-400 text-blue-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-blue-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">phone_iphone</mat-icon>
                    Phone Verified
                  </span>
                }
                @if (p.emailVerified) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-indigo-400 text-indigo-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-indigo-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">mail</mat-icon>
                    Email Verified
                  </span>
                }
                <span class="inline-flex items-center gap-1 rounded-full bg-slate-200 text-slate-700 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-slate-300">
                  <mat-icon class="text-[12px] h-[12px] w-[12px]">location_on</mat-icon>
                  {{ p.neighborhood }}
                </span>
              </div>
              <p class="text-emerald-100 text-sm font-medium">{{ p.profession }}</p>
            </div>
          </div>

          <!-- Stats Row -->
          <div class="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/20">
            <div class="text-center">
              <div class="text-2xl font-bold">⭐ {{ p.rating.toFixed(1) }}</div>
              <div class="text-xs text-emerald-200 mt-0.5">Rating</div>
            </div>
            <div class="text-center">
              <div class="text-2xl font-bold">\${{ p.baseRate }}</div>
              <div class="text-xs text-emerald-200 mt-0.5">Starting at</div>
            </div>
            <div class="text-center">
              <div class="text-2xl font-bold">{{ p.completedJobs }}</div>
              <div class="text-xs text-emerald-200 mt-0.5">Jobs Done</div>
            </div>
          </div>
        </div>

        <!-- Trust Tags -->
        @if (hasTrustTags(p.trustTags)) {
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
            <h2 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">What neighbors say</h2>
            <div class="flex flex-wrap gap-2">
              @for (tag of getTrustTags(p.trustTags); track tag.key) {
                <div class="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl border border-emerald-100">
                  <span class="text-base">{{ tag.emoji }}</span>
                  <span class="text-sm font-semibold">{{ tag.label }}</span>
                  <span class="bg-emerald-200/50 text-emerald-800 text-[10px] px-1.5 py-0.5 rounded-full font-bold">{{ tag.count }}</span>
                </div>
              }
            </div>
          </div>
        }

        <!-- Bio -->
        @if (p.bio) {
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
            <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">About</h2>
            <p class="text-slate-700 leading-relaxed">{{ p.bio }}</p>
          </div>
        }

        <!-- Portfolio / Certification -->
        @if (p.certificationUrl) {
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
            <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Portfolio</h2>
            <a [href]="p.certificationUrl" target="_blank" rel="noopener"
              class="inline-flex items-center gap-2 text-emerald-600 font-medium hover:underline">
              <mat-icon class="text-[18px] h-[18px] w-[18px]">open_in_new</mat-icon>
              View License / Portfolio
            </a>
          </div>
        }

        <!-- Book Now CTA -->
        <a [routerLink]="['/request']" [queryParams]="{ proId: p.id, proName: p.name, profession: p.profession, rate: p.baseRate }"
          class="flex w-full justify-center items-center rounded-xl bg-emerald-600 px-4 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all">
          <mat-icon class="mr-2 text-[20px] h-[20px] w-[20px]">calendar_month</mat-icon>
          Book {{ p.name.split(' ')[0] }} — Starting at \${{ p.baseRate }}
        </a>
      } @else {
        <div class="text-center py-16 text-slate-400">
          <mat-icon class="text-5xl h-12 w-12 mb-3">person_off</mat-icon>
          <p class="text-lg font-medium">Professional not found</p>
          <a routerLink="/" class="text-emerald-600 font-medium mt-2 inline-block hover:underline">← Back to Dashboard</a>
        </div>
      }
    </div>
  `
})
export class ProProfileComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private platformId = inject(PLATFORM_ID);

  pro = signal<ProProfile | null>(null);
  loading = signal(true);

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const proId = this.route.snapshot.paramMap.get('id');
      if (proId) {
        this.api.getPro(proId).subscribe({
          next: (data) => { this.pro.set(data); this.loading.set(false); },
          error: () => { this.loading.set(false); }
        });
      }
    } else {
      this.loading.set(false);
    }
  }

  getTrustTags(tags: Record<string, number> | undefined) {
    if (!tags) return [];
    return Object.entries(tags)
      .map(([key, count]) => {
        const info = TRUST_TAGS.find(t => t.key === key);
        return { key, count, label: info?.label || key, emoji: info?.emoji || '✨' };
      })
      .sort((a, b) => b.count - a.count);
  }

  hasTrustTags(tags: Record<string, number> | undefined): boolean {
    return !!tags && Object.keys(tags).length > 0;
  }
}

import { TRUST_TAGS } from '../../constants/trust';
