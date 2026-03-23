import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { NEIGHBORHOOD_NAMES } from '../../constants/neighborhoods';
import { VERIFICATION_BADGES } from '../../constants/trust';
import { ImageOptimizerService } from '../../services/image-optimizer.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="max-w-2xl mx-auto p-4 sm:p-6">
      <!-- Back -->
      <div class="mb-6 flex items-center gap-3">
        <a routerLink="/" class="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-500">
          <mat-icon>arrow_back</mat-icon>
        </a>
        <h1 class="text-2xl font-extrabold tracking-tight text-slate-900">Edit Profile</h1>
      </div>

      @if (loading()) {
        <div class="flex justify-center p-12">
          <mat-icon class="animate-spin text-slate-400">refresh</mat-icon>
        </div>
      } @else {
        <!-- Avatar + Name Header -->
        <div class="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-6 text-white mb-6 shadow-lg">
          <div class="flex items-center gap-4">
            @if (auth.user()?.photoURL) {
              <img [src]="auth.user()!.photoURL" class="w-16 h-16 rounded-2xl ring-2 ring-white/30" alt="avatar">
            } @else {
              <div class="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-bold backdrop-blur-sm">
                {{ (profile.name || '?')[0] }}
              </div>
            }
            <div>
              <h2 class="text-xl font-bold">{{ profile.name }}</h2>
              <p class="text-emerald-200 text-sm mb-2">{{ auth.user()?.email }}</p>
              
              <!-- Badge Row -->
              <div class="flex flex-wrap gap-2 mb-2">
                @if (profile.isFounderVerified) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-amber-400 text-amber-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-amber-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">verified</mat-icon>
                    Founder
                  </span>
                }
                @if (profile.completedJobs >= 3) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-emerald-400 text-emerald-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-emerald-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">stars</mat-icon>
                    Trusted Helper
                  </span>
                }
                @if (profile.phoneNumber) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-blue-400 text-blue-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-blue-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">phone_iphone</mat-icon>
                    Phone
                  </span>
                }
                @if (profile.emailVerified) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-indigo-400 text-indigo-900 text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase ring-1 ring-indigo-300">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">mail</mat-icon>
                    Email
                  </span>
                }
              </div>

              <div class="flex items-center gap-2">
                <span class="text-amber-300">⭐ {{ profile.rating?.toFixed(1) || '5.0' }}</span>
                <span class="text-emerald-200/70 text-xs">•</span>
                <span class="text-emerald-200 text-xs">📍 {{ profile.neighborhood }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Profile Form -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-6">
          <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Basic Info</h2>

          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Display Name</label>
              <input [(ngModel)]="profile.name" type="text"
                class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all" />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <div class="relative">
                <input [(ngModel)]="profile.phoneNumber" type="tel" placeholder="910-555-0123"
                  class="w-full rounded-xl border-slate-300 pl-11 pr-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all" />
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <mat-icon class="text-slate-400 text-[18px]">phone</mat-icon>
                </div>
              </div>
              <p class="text-[10px] text-slate-400 mt-1">Used for emergency SMS and safety features only.</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Neighborhood</label>
              <select [(ngModel)]="profile.neighborhood"
                class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all">
                @for (n of neighborhoods; track n) {
                  <option [value]="n">📍 {{ n }}</option>
                }
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Bio</label>
              <textarea [(ngModel)]="profile.bio" rows="3" placeholder="Tell neighbors about yourself..."
                class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none"></textarea>
            </div>
          </div>
        </div>

        <!-- Professional Settings -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider">Professional Mode</h2>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="profile.isProfessional" class="sr-only peer">
              <div class="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>

          @if (profile.isProfessional) {
            <div class="space-y-4 pt-2 border-t border-slate-100">
              <div class="mt-4">
                <label class="block text-sm font-medium text-slate-700 mb-1">Profession</label>
                <input [(ngModel)]="profile.profession" type="text" placeholder="e.g. Barber, Lawn Care, Plumber"
                  class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all" />
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Base Rate ($)</label>
                <input [(ngModel)]="profile.baseRate" type="number" min="5" max="500" placeholder="25"
                  class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all" />
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Portfolio / Certification URL</label>
                <input [(ngModel)]="profile.certificationUrl" type="url" placeholder="https://..."
                  class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all" />
              </div>

              <!-- Portfolio Upload -->
              <div class="pt-4 border-t border-slate-100">
                <label class="block text-sm font-semibold text-slate-700 mb-2">My Portfolio <span class="font-normal text-slate-400">(up to 8 photos)</span></label>
                <p class="text-xs text-slate-400 mb-3">Showcase your best work to earn trust from neighbors</p>
                <input type="file" accept="image/*" multiple (change)="onPortfolioSelected($event)" class="hidden" #portfolioInput>
                <div class="flex flex-wrap gap-2">
                  @for (img of profile.portfolioImages || []; track $index) {
                    <div class="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shadow-sm group">
                      <img [src]="img.url" [alt]="img.caption || 'Portfolio'" class="w-full h-full object-cover">
                      <button type="button" (click)="deletePortfolioImage($index)"
                        class="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center shadow-md hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100">
                        <mat-icon class="text-[12px] h-[12px] w-[12px]">close</mat-icon>
                      </button>
                      @if (img.caption) {
                        <span class="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[8px] px-1 py-0.5 truncate">{{ img.caption }}</span>
                      }
                    </div>
                  }
                  @if ((profile.portfolioImages || []).length < 8) {
                    <button type="button" (click)="portfolioInput.click()"
                      class="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center hover:border-emerald-400 hover:bg-emerald-50/30 transition-all cursor-pointer">
                      <mat-icon class="text-slate-400 text-[20px] h-[20px] w-[20px]">add_a_photo</mat-icon>
                      <span class="text-[9px] text-slate-400 mt-0.5">Add</span>
                    </button>
                  }
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Community Verification Badges -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-6">
          <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Community Verification</h2>
          <p class="text-xs text-slate-400 mb-4">Earn trust badges to stand out to neighbors</p>
          <div class="space-y-3">
            @for (badge of verificationBadges; track badge.type) {
              <div class="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50/50 transition-colors">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-full flex items-center justify-center" [class]="badge.bgColor">
                    <mat-icon class="text-[20px] h-[20px] w-[20px]" [class]="badge.textColor">{{ badge.icon }}</mat-icon>
                  </div>
                  <div>
                    <p class="text-sm font-semibold text-slate-900">{{ badge.label }}</p>
                    <p class="text-xs text-slate-400">{{ badge.description }}</p>
                  </div>
                </div>
                @if (hasBadge(badge.type)) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">check_circle</mat-icon>
                    Verified
                  </span>
                } @else {
                  <button (click)="requestBadge(badge.type)"
                    class="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-slate-300 text-slate-600 hover:bg-slate-100 transition-colors">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">shield</mat-icon>
                    Request
                  </button>
                }
              </div>
            }
          </div>
        </div>

        <!-- Save Button -->
        <button (click)="saveProfile()" [disabled]="saving()"
          class="flex w-full justify-center items-center rounded-xl bg-emerald-600 px-4 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
          @if (saving()) {
            <mat-icon class="animate-spin mr-2 text-[18px] h-[18px] w-[18px]">refresh</mat-icon>
            Saving...
          } @else {
            <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">save</mat-icon>
            Save Changes
          }
        </button>
      }
    </div>
  `
})
export class ProfileComponent implements OnInit {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  private snackBar = inject(MatSnackBar);
  private imageOptimizer = inject(ImageOptimizerService);
  auth = inject(AuthService);

  loading = signal(true);
  saving = signal(false);
  neighborhoods = NEIGHBORHOOD_NAMES;
  verificationBadges = VERIFICATION_BADGES;

  profile: any = {
    name: '',
    neighborhood: 'Haymount',
    bio: '',
    rating: 5.0,
    isProfessional: false,
    profession: '',
    baseRate: 25,
    certificationUrl: '',
    completedJobs: 0,
    phoneNumber: '',
    emailVerified: false,
    isFounderVerified: false
  };

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const uid = this.auth.user()?.uid;
      if (uid) {
        // Load profile
        this.http.get<any>(`/api/users/${uid}`).subscribe({
          next: (data) => {
            this.profile = { ...this.profile, ...data };
            this.loading.set(false);
          },
          error: () => { this.loading.set(false); }
        });
      } else {
        this.loading.set(false);
      }
    } else {
      this.loading.set(false);
    }
  }

  saveProfile() {
    const uid = this.auth.user()?.uid;
    if (!uid) return;

    this.saving.set(true);
    this.http.patch<any>(`/api/users/${uid}`, {
      name: this.profile.name,
      neighborhood: this.profile.neighborhood,
      bio: this.profile.bio,
      phoneNumber: this.profile.phoneNumber,
      isProfessional: this.profile.isProfessional,
      profession: this.profile.profession,
      baseRate: this.profile.baseRate,
      certificationUrl: this.profile.certificationUrl,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open('Profile updated! ✅', 'OK', { duration: 3000 });
      },
      error: () => {
        this.saving.set(false);
        this.snackBar.open('Failed to save profile.', 'OK', { duration: 3000 });
      }
    });
  }

  async onPortfolioSelected(event: Event) {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    const uid = this.auth.user()?.uid;
    if (!uid) return;
    const currentCount = (this.profile.portfolioImages || []).length;
    const remaining = 8 - currentCount;
    const toProcess = Array.from(files).slice(0, remaining);
    
    const images: string[] = [];
    for (const file of toProcess) {
      if (file.size > 15 * 1024 * 1024) continue; // Allow up to 15MB since we compress
      try {
        const compressedUrl = await this.imageOptimizer.compressFile(file, 1080, 1080, 0.75);
        images.push(compressedUrl);
      } catch (e) {
        console.warn('Failed to compress image', e);
      }
    }
    
    if (images.length > 0) {
      this.http.post<any>(`/api/users/${uid}/portfolio`, { images }).subscribe({
        next: () => {
          // Reload profile to get updated images
          this.http.get<any>(`/api/users/${uid}`).subscribe({
            next: (data) => {
              this.profile = { ...this.profile, ...data };
              this.snackBar.open('Portfolio updated! 📸', 'OK', { duration: 3000 });
            }
          });
        }
      });
    }
    (event.target as HTMLInputElement).value = '';
  }

  deletePortfolioImage(index: number) {
    const uid = this.auth.user()?.uid;
    if (!uid) return;
    this.http.delete<any>(`/api/users/${uid}/portfolio/${index}`).subscribe({
      next: () => {
        if (this.profile.portfolioImages) {
          this.profile.portfolioImages.splice(index, 1);
        }
        this.snackBar.open('Photo removed.', 'OK', { duration: 2000 });
      }
    });
  }

  hasBadge(type: string): boolean {
    return (this.profile.verificationBadges || []).some((b: any) => b.type === type && b.status === 'verified');
  }

  requestBadge(type: string) {
    const uid = this.auth.user()?.uid;
    if (!uid) return;
    this.http.post<any>(`/api/users/${uid}/verify`, { badgeType: type }).subscribe({
      next: () => {
        // Reload profile
        this.http.get<any>(`/api/users/${uid}`).subscribe({
          next: (data) => {
            this.profile = { ...this.profile, ...data };
            this.snackBar.open('Badge verified! \u2705', 'OK', { duration: 3000 });
          }
        });
      }
    });
  }
}
