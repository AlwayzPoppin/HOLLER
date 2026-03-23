import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../services/api.service';
import { CATEGORY_EMOJI_MAP } from '../../constants/categories';
import { TRUST_TAGS, VERIFICATION_BADGES } from '../../constants/trust';

interface UserProfile {
  id: string;
  name: string;
  neighborhood: string;
  rating: number;
  isProfessional: boolean;
  profession: string | null;
  bio: string | null;
  tasksCompleted: number;
  tasksPosted: number;
  reviews: Review[];
  memberSince: string;
  portfolioImages?: { url: string; caption?: string; addedAt: string }[];
  trustTags?: Record<string, number>;
  verificationBadges?: { type: string; status: string; verifiedAt?: string }[];
}

interface Review {
  favorId: string;
  category: string;
  title: string;
  score: number;
  review: string;
  fromName: string;
  date: string;
}

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  template: `
    <div class="max-w-2xl mx-auto p-4 sm:p-6">
      @if (loading()) {
        <div class="flex justify-center p-12">
          <mat-icon class="animate-spin text-slate-400">refresh</mat-icon>
        </div>
      } @else if (profile(); as p) {
        <!-- Back -->
        <div class="mb-6 flex items-center gap-3">
          <a routerLink="/" class="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-500">
            <mat-icon>arrow_back</mat-icon>
          </a>
          <span class="text-sm text-slate-400">Neighbor Profile</span>
        </div>

        <!-- Hero Section -->
        <div class="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 sm:p-8 text-white mb-6 shadow-lg relative overflow-hidden">
          <!-- Decorative circles -->
          <div class="absolute -top-12 -right-12 w-40 h-40 bg-emerald-500/10 rounded-full"></div>
          <div class="absolute -bottom-8 -left-8 w-32 h-32 bg-emerald-500/5 rounded-full"></div>

          <div class="flex items-start gap-4 relative z-10">
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-2xl font-bold shadow-lg">
              {{ p.name[0] }}
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
                <h1 class="text-2xl font-bold">{{ p.name }}</h1>
                @if (p.isProfessional) {
                  <span class="bg-amber-400 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">PRO</span>
                }
              </div>
              @if (p.profession) {
                <p class="text-slate-300 text-sm font-medium">{{ p.profession }}</p>
              }
              <p class="text-slate-400 text-sm mt-1">📍 {{ p.neighborhood || 'Fayetteville' }}</p>
              <p class="text-slate-500 text-xs mt-1">Neighbor since {{ formatMemberSince(p.memberSince) }}</p>
            </div>
          </div>

          <!-- Trust Stats Grid -->
          <div class="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/10 relative z-10">
            <div class="text-center">
              <div class="text-2xl font-bold">⭐ {{ p.rating > 0 ? p.rating.toFixed(1) : '—' }}</div>
              <div class="text-xs text-slate-400 mt-0.5">Rating</div>
            </div>
            <div class="text-center">
              <div class="text-2xl font-bold">🤝 {{ p.tasksCompleted }}</div>
              <div class="text-xs text-slate-400 mt-0.5">Tasks Done</div>
            </div>
            <div class="text-center">
              <div class="text-2xl font-bold">📣 {{ p.tasksPosted }}</div>
              <div class="text-xs text-slate-400 mt-0.5">Tasks Posted</div>
            </div>
          </div>
        </div>

        <!-- Verification Badges -->
        <div class="flex flex-wrap gap-2 mb-6">
          <div class="bg-white rounded-xl border border-emerald-200 px-3 py-2.5 flex items-center gap-2">
            <div class="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
              <mat-icon class="text-emerald-600 text-[16px] h-[16px] w-[16px]">verified_user</mat-icon>
            </div>
            <div>
              <p class="text-xs font-semibold text-emerald-800">Identity Verified</p>
              <p class="text-[10px] text-emerald-600">Via secure login</p>
            </div>
          </div>
          @for (badge of p.verificationBadges || []; track badge.type) {
            <div class="rounded-xl border px-3 py-2.5 flex items-center gap-2"
              [class]="getBadgeStyle(badge.type).bg + ' ' + getBadgeStyle(badge.type).border">
              <div class="w-8 h-8 rounded-full flex items-center justify-center" [class]="getBadgeStyle(badge.type).iconBg">
                <mat-icon class="text-[16px] h-[16px] w-[16px]" [class]="getBadgeStyle(badge.type).iconColor">{{ getBadgeStyle(badge.type).icon }}</mat-icon>
              </div>
              <div>
                <p class="text-xs font-semibold" [class]="getBadgeStyle(badge.type).text">{{ getBadgeStyle(badge.type).label }}</p>
                <p class="text-[10px] text-slate-400">Verified</p>
              </div>
            </div>
          }
        </div>

        <!-- Trust Tags -->
        @if (getTopTags(p).length > 0) {
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
            <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <mat-icon class="text-[16px] h-[16px] w-[16px] text-emerald-500">thumb_up</mat-icon>
              Neighbor Trust Tags
            </h2>
            <div class="flex flex-wrap gap-2">
              @for (tag of getTopTags(p); track tag.key) {
                <div class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset"
                  [class]="tag.count >= 3 ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-slate-50 text-slate-600 ring-slate-300'">
                  <span>{{ tag.emoji }}</span>
                  <span>{{ tag.label }}</span>
                  <span class="text-[10px] font-bold opacity-60">&times;{{ tag.count }}</span>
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

        <!-- Portfolio Gallery -->
        @if (p.portfolioImages && p.portfolioImages.length > 0) {
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
            <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <mat-icon class="text-[16px] h-[16px] w-[16px] text-amber-500">photo_library</mat-icon>
              Previous Work
            </h2>
            <div class="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
              @for (img of p.portfolioImages; track $index) {
                <div class="relative flex-shrink-0 w-28 h-28 rounded-xl overflow-hidden border border-slate-200 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                  (click)="lightboxImage.set(img.url)">
                  <img [src]="img.url" [alt]="img.caption || 'Work sample'" class="w-full h-full object-cover">
                  @if (img.caption) {
                    <span class="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[9px] px-1.5 py-1 truncate">{{ img.caption }}</span>
                  }
                </div>
              }
            </div>
          </div>
        }

        <!-- Lightbox -->
        @if (lightboxImage()) {
          <div class="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" (click)="lightboxImage.set(null)">
            <button class="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
              (click)="lightboxImage.set(null)">
              <mat-icon class="text-[32px] h-[32px] w-[32px]">close</mat-icon>
            </button>
            <img [src]="lightboxImage()" alt="Full size" class="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" (click)="$event.stopPropagation()">
          </div>
        }

        <!-- Shoutouts Feed -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
          <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
            Shoutouts
            @if (p.reviews.length > 0) {
              <span class="text-emerald-600 ml-1">({{ p.reviews.length }})</span>
            }
          </h2>
          @if (p.reviews.length === 0) {
            <div class="text-center py-8">
              <span class="text-3xl mb-2 block">💬</span>
              <p class="text-sm text-slate-500">No shoutouts yet.</p>
              <p class="text-sm text-slate-400 mt-1">Be the first to <a routerLink="/request" class="text-emerald-600 font-medium hover:underline">holler</a> for {{ p.name.split(' ')[0] }}'s help!</p>
            </div>
          } @else {
            <div class="space-y-3">
              @for (review of p.reviews; track review.favorId) {
                <div class="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2">
                      <span class="text-sm">{{ getCategoryEmoji(review.category) }}</span>
                      <span class="text-xs font-medium text-slate-500">{{ review.category }}</span>
                      <div class="flex text-amber-400">
                        @for (star of [1,2,3,4,5]; track star) {
                          <mat-icon class="text-[14px] h-[14px] w-[14px]"
                            [class.text-amber-400]="star <= review.score"
                            [class.text-slate-200]="star > review.score">star</mat-icon>
                        }
                      </div>
                    </div>
                  </div>
                  <p class="text-sm text-slate-700 leading-relaxed">"{{ review.review }}"</p>
                  <p class="text-xs text-slate-400 mt-2">— {{ review.fromName }}</p>
                </div>
              }
            </div>
          }
        </div>
      } @else {
        <div class="text-center py-16 text-slate-400">
          <mat-icon class="text-5xl h-12 w-12 mb-3">person_off</mat-icon>
          <p class="text-lg font-medium">User not found</p>
          <a routerLink="/" class="text-emerald-600 font-medium mt-2 inline-block hover:underline">← Back to Dashboard</a>
        </div>
      }
    </div>
  `
})
export class UserProfileComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private platformId = inject(PLATFORM_ID);

  profile = signal<UserProfile | null>(null);
  loading = signal(true);
  lightboxImage = signal<string | null>(null);

  private readonly categoryEmojis = CATEGORY_EMOJI_MAP;

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const userId = this.route.snapshot.paramMap.get('id');
      if (userId) {
        this.api.getUserProfile(userId).subscribe({
          next: (data) => { this.profile.set(data); this.loading.set(false); },
          error: () => { this.loading.set(false); }
        });
      }
    } else {
      this.loading.set(false);
    }
  }

  getCategoryEmoji(cat: string): string {
    return this.categoryEmojis[cat] || '📌';
  }

  formatMemberSince(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  getBadgeStyle(type: string): { bg: string; border: string; iconBg: string; iconColor: string; text: string; label: string; icon: string } {
    const badge = VERIFICATION_BADGES.find(b => b.type === type);
    if (!badge) return { bg: 'bg-white', border: 'border-slate-200', iconBg: 'bg-slate-100', iconColor: 'text-slate-500', text: 'text-slate-700', label: type, icon: 'shield' };
    return {
      bg: badge.bgColor,
      border: badge.borderColor,
      iconBg: badge.bgColor,
      iconColor: badge.textColor,
      text: badge.textColor,
      label: badge.shortLabel,
      icon: badge.icon,
    };
  }

  getTopTags(p: UserProfile): { key: string; label: string; emoji: string; count: number }[] {
    if (!p.trustTags) return [];
    return Object.entries(p.trustTags)
      .map(([key, count]) => {
        const tag = TRUST_TAGS.find(t => t.key === key);
        return { key, label: tag?.label || key, emoji: tag?.emoji || '👍', count };
      })
      .sort((a, b) => b.count - a.count);
  }
}
