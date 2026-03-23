import { Component, inject, signal, computed, OnInit, OnDestroy, PLATFORM_ID, effect } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AnalyticsService } from '../../services/analytics.service';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { Favor } from '../../models/favor.model';
import { TimeAgoPipe } from '../../pipes/time-ago.pipe';

import { CATEGORY_NAMES, CATEGORY_EMOJI_MAP } from '../../constants/categories';

const CATEGORIES = ['All', ...CATEGORY_NAMES];
const POLL_INTERVAL = 30_000;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatSnackBarModule, TimeAgoPipe],
  template: `
    <div class="max-w-3xl mx-auto p-4 sm:p-6">
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold tracking-tight text-slate-900">Available Tasks</h1>
        <p class="text-slate-500 mt-1">Find people to help near you</p>
      </div>

      <!-- View Toggle: Tasks vs Pros -->
      <div class="flex gap-2 mb-5">
        <button (click)="viewMode.set('tasks')"
          [class]="viewMode() === 'tasks'
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'"
          class="rounded-xl px-4 py-2 text-sm font-semibold transition-all">
          💬 Tasks
        </button>
        <button (click)="viewMode.set('pros'); loadPros()"
          [class]="viewMode() === 'pros'
            ? 'bg-amber-500 text-white'
            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'"
          class="rounded-xl px-4 py-2 text-sm font-semibold transition-all">
          ⭐ Verified Pros
        </button>
      </div>

      @if (viewMode() === 'tasks') {
      <!-- Category Filter (emoji pills, edge-to-edge scroll with fade) -->
      <div class="relative">
        <div class="flex gap-2 overflow-x-auto pb-4 mb-4 -mx-4 px-4 sm:-mx-6 sm:px-6 scrollbar-hide scroll-fade">
          @for (cat of categories; track cat) {
            <button (click)="activeCategory.set(cat)"
              [class]="activeCategory() === cat
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100/70 text-slate-600 hover:bg-slate-200/80 ring-1 ring-slate-200/60'"
              class="whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all">
              {{ getCategoryEmoji(cat) }} {{ cat }}
            </button>
          }
        </div>
        <div class="absolute right-0 top-0 bottom-4 w-8 bg-gradient-to-l from-[#f8fafc] to-transparent pointer-events-none sm:hidden"></div>
      </div>

      <div class="space-y-4">
        @if (loading()) {
          <!-- Skeleton Loaders -->
          @for (i of [1, 2, 3]; track i) {
            <div class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 animate-pulse">
              <div class="flex justify-between items-start mb-4">
                <div class="flex-1">
                  <div class="flex gap-2 mb-2">
                    <div class="h-6 w-20 bg-slate-200 rounded-md"></div>
                    <div class="h-6 w-16 bg-slate-100 rounded-md"></div>
                  </div>
                  <div class="h-6 w-3/4 bg-slate-200 rounded-md"></div>
                </div>
                <div class="h-8 w-16 bg-slate-200 rounded-md"></div>
              </div>
              <div class="h-4 w-full bg-slate-100 rounded mb-2"></div>
              <div class="h-4 w-2/3 bg-slate-100 rounded mb-6"></div>
              <div class="flex justify-between items-center pt-4 border-t border-slate-100">
                <div class="flex gap-4">
                  <div class="h-4 w-24 bg-slate-100 rounded"></div>
                  <div class="h-4 w-16 bg-slate-100 rounded"></div>
                </div>
                <div class="h-9 w-28 bg-emerald-100 rounded-xl"></div>
              </div>
            </div>
          }
        } @else if (filteredFavors().length === 0 && upcomingFavors().length === 0 && activeCategory() === 'All') {
          <div class="text-center py-16 px-8 bg-gradient-to-b from-emerald-50 to-slate-50 rounded-2xl border border-emerald-100">
            <div class="text-5xl mb-4">📣</div>
            <h3 class="text-xl font-bold text-slate-900 mb-2">It's quiet right now...</h3>
            <p class="text-slate-500 mb-6 max-w-sm mx-auto">Be the first to holler for some help! Post a task and let your neighbors know you need a hand.</p>
            <a routerLink="/request" class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all hover:scale-105">
              <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">add</mat-icon>
              Post a Task
            </a>
          </div>
        } @else if (filteredFavors().length === 0 && activeCategory() !== 'All') {
          <div class="text-center py-12 px-8 bg-gradient-to-b from-slate-50 to-white rounded-2xl border border-slate-200">
            <div class="text-4xl mb-3">🔍</div>
            <h3 class="text-lg font-bold text-slate-800 mb-1">No {{ activeCategory() }} tasks right now</h3>
            <p class="text-slate-400 text-sm mb-5">Be the first to know when one pops up, or post your own.</p>
            <div class="flex flex-col sm:flex-row gap-3 justify-center">
              <a routerLink="/request"
                class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-all">
                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">add</mat-icon>
                Need {{ activeCategory() }} Help?
              </a>
            </div>
          </div>
        } @else {
          <!-- Available Tasks -->
          @for (favor of filteredFavors(); track favor.id) {
            <div class="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-200"
              [class.animate-claim]="claimingId() === favor.id">
              <a [routerLink]="['/favor', favor.id]" class="block p-5 sm:p-6 cursor-pointer">
                <div class="flex justify-between items-start mb-4">
                  <div>
                    <div class="flex items-center gap-2 mb-1">
                      <span class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        {{ getCategoryEmoji(favor.category) }} {{ favor.category }}
                      </span>
                      @if (favor.notifyFavoritesFirst) {
                        <span class="inline-flex items-center rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                          <mat-icon class="text-[14px] h-[14px] w-[14px] mr-1">star</mat-icon>
                          Exclusive
                        </span>
                      }
                      @if (favor.status === 'Paid') {
                        <span class="inline-flex items-center rounded-md bg-purple-50 px-2 py-1 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-600/20">
                          <mat-icon class="text-[14px] h-[14px] w-[14px] mr-1">verified</mat-icon>
                          Verified
                        </span>
                      }
                    </div>
                    <h3 class="text-xl font-semibold text-slate-900">{{ favor.title }}</h3>
                  </div>
                  <span class="text-2xl font-bold text-slate-900">\${{ favor.pay }}</span>
                </div>
                <p class="text-slate-600 mb-6 line-clamp-2">{{ favor.description }}</p>
                @if (favor.category === 'Shopping') {
                  <div class="flex items-center gap-1.5 mb-4 text-xs font-medium text-indigo-600 bg-indigo-50 rounded-lg px-3 py-1.5 w-fit ring-1 ring-inset ring-indigo-500/20">
                    <span>📝</span> Has Shopping List — tap to preview
                  </div>
                }
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
                  <div class="flex items-center gap-4 text-sm text-slate-500">
                    <div class="flex items-center gap-1">
                      <mat-icon class="text-[18px] h-[18px] w-[18px]">location_on</mat-icon>
                      {{ favor.location }}
                    </div>
                    <div class="flex items-center gap-1" (click)="$event.stopPropagation(); $event.preventDefault()">
                      <mat-icon class="text-[16px] h-[16px] w-[16px]">person</mat-icon>
                      <a [routerLink]="['/user', favor.askerId]" class="text-sm font-medium text-slate-600 hover:text-emerald-600 hover:underline transition-colors">{{ favor.askerName || 'Unknown' }}</a>
                    </div>
                    <div class="flex items-center gap-1 text-amber-500">
                      <mat-icon class="text-[16px] h-[16px] w-[16px]">star</mat-icon>
                      <span class="text-sm font-medium">{{ favor.askerRating?.toFixed(1) || '—' }}</span>
                    </div>
                    <div class="flex items-center gap-1">
                      <mat-icon class="text-[18px] h-[18px] w-[18px]">schedule</mat-icon>
                      {{ favor.createdAt | timeAgo }}
                    </div>
                  </div>
                  @if (favor.askerId === auth.user()?.uid) {
                    <span class="inline-flex items-center gap-1 text-sm text-slate-400 font-medium">
                      <mat-icon class="text-[16px] h-[16px] w-[16px]">person</mat-icon>
                      Your Task
                    </span>
                  } @else {
                    <button (click)="claimFavor($event, favor.id)"
                      [disabled]="claimingId() !== null"
                      class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 transition-colors w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed">
                      @if (claimingId() === favor.id) {
                        <mat-icon class="animate-spin mr-2 text-[18px] h-[18px] w-[18px]">refresh</mat-icon>
                        Claiming...
                      } @else {
                        Claim Task
                      }
                    </button>
                  }
                </div>
              </a>
            </div>
          }

          <!-- Upcoming Exclusive Tasks -->
          @if (upcomingFavors().length > 0) {
            <div class="mt-8 mb-4">
              <h2 class="text-lg font-semibold text-slate-700 flex items-center gap-2">
                <mat-icon class="text-amber-500 text-[20px] h-[20px] w-[20px]">lock_clock</mat-icon>
                Upcoming — Exclusive Window
              </h2>
              <p class="text-sm text-slate-500 mt-0.5">These tasks are currently reserved for preferred helpers. They'll open to everyone soon.</p>
            </div>
            @for (favor of upcomingFavors(); track favor.id) {
              <div class="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden opacity-75">
                <div class="p-5 sm:p-6">
                  <div class="flex justify-between items-start mb-3">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="inline-flex items-center rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                          <mat-icon class="text-[14px] h-[14px] w-[14px] mr-1">lock</mat-icon>
                          Favorites Only
                        </span>
                        <span class="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/10">
                          {{ getCategoryEmoji(favor.category) }} {{ favor.category }}
                        </span>
                      </div>
                      <h3 class="text-lg font-semibold text-slate-700">{{ favor.title }}</h3>
                    </div>
                    <span class="text-xl font-bold text-slate-600">\${{ favor.pay }}</span>
                  </div>
                  <p class="text-slate-500 mb-4 line-clamp-1 text-sm">{{ favor.description }}</p>
                  <div class="flex items-center gap-2 text-sm">
                    <mat-icon class="text-[16px] h-[16px] w-[16px] text-amber-500">timer</mat-icon>
                    <span class="font-medium text-amber-700">Available {{ favor.availableAt | timeAgo }}</span>
                  </div>
                </div>
              </div>
            }
          }
        }
      </div>
      } <!-- end tasks view -->

      @if (viewMode() === 'pros') {
        @if (prosLoading()) {
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
                <div class="flex items-center gap-3 mb-3">
                  <div class="w-12 h-12 rounded-xl bg-slate-200"></div>
                  <div class="flex-1">
                    <div class="h-5 w-24 bg-slate-200 rounded mb-1"></div>
                    <div class="h-3 w-16 bg-slate-100 rounded"></div>
                  </div>
                </div>
                <div class="h-4 w-full bg-slate-100 rounded"></div>
              </div>
            }
          </div>
        } @else if (pros().length === 0) {
          <div class="text-center py-16 bg-gradient-to-b from-amber-50 to-slate-50 rounded-2xl border border-amber-100">
            <div class="text-5xl mb-4">👷</div>
            <h3 class="text-xl font-bold text-slate-900 mb-2">No Verified Pros Yet</h3>
            <p class="text-slate-500 max-w-sm mx-auto">Professionals in your area will appear here once verified.</p>
          </div>
        } @else {
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            @for (pro of pros(); track pro.id) {
              <a [routerLink]="['/pro', pro.id]" class="block bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md hover:border-emerald-200 transition-all">
                <div class="flex items-center gap-3 mb-3">
                  <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-lg font-bold">
                    {{ pro.name[0] }}
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-semibold text-slate-900 truncate">{{ pro.name }}</span>
                      <span class="bg-amber-100 text-amber-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">PRO</span>
                    </div>
                    <p class="text-xs text-slate-500">{{ pro.profession }} • 📍 {{ pro.neighborhood }}</p>
                  </div>
                </div>
                <div class="flex items-center justify-between text-sm">
                  <span class="text-slate-600">⭐ {{ pro.rating.toFixed(1) }} • {{ pro.completedJobs }} jobs</span>
                  <span class="font-semibold text-emerald-600">From \${{ pro.baseRate }}</span>
                </div>
              </a>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .animate-claim {
      animation: claimFadeOut 0.4s ease-out forwards;
      animation-delay: 0.3s;
    }
    @keyframes claimFadeOut {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.5; transform: scale(0.98); border-color: #10b981; }
      100% { opacity: 0; transform: scale(0.95) translateY(-8px); height: 0; margin: 0; padding: 0; overflow: hidden; }
    }
    .scrollbar-hide::-webkit-scrollbar { display: none; }
    .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private platformId = inject(PLATFORM_ID);
  private snackBar = inject(MatSnackBar);
  private analytics = inject(AnalyticsService);
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  auth = inject(AuthService);
  
  favors = signal<Favor[]>([]);
  filteredFavors = signal<Favor[]>([]);
  upcomingFavors = signal<(Favor & { availableAt: string })[]>([]);
  pros = signal<any[]>([]);
  loading = signal(true);
  prosLoading = signal(false);
  claimingId = signal<string | null>(null);
  activeCategory = signal('All');
  viewMode = signal<'tasks' | 'pros'>('tasks');
  categories = CATEGORIES;


  constructor() {
    effect(() => {
      const _user = this.auth.user();
      if (isPlatformBrowser(this.platformId) && _user) {
        this.loadFavors();
      }
    });
    effect(() => {
      const cat = this.activeCategory();
      const all = this.favors();
      this.filteredFavors.set(
        cat === 'All' ? all : all.filter(f => f.category === cat)
      );
    });
  }

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.pollTimer = setInterval(() => this.loadFavors(), POLL_INTERVAL);

    } else {
      this.loading.set(false);
    }
  }

  ngOnDestroy() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  loadFavors() {
    this.loading.set(true);
    this.api.getFavors(this.auth.user()?.uid || '').subscribe({
      next: (data) => {
        this.favors.set(data.available);
        this.upcomingFavors.set(data.upcoming);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  loadPros() {
    this.prosLoading.set(true);
    this.api.getPros().subscribe({
      next: (data) => { this.pros.set(data); this.prosLoading.set(false); },
      error: () => { this.prosLoading.set(false); }
    });
  }

  claimFavor(event: Event, favorId: string) {
    event.preventDefault();
    event.stopPropagation();

    if (!this.auth.requireAuthAndOnboarding()) return;

    // Confirmation to prevent fat-finger on mobile
    if (!confirm('Claim this task? You\'ll be assigned as the helper.')) return;

    if ('vibrate' in navigator) navigator.vibrate(10);
    this.claimingId.set(favorId);

    this.api.updateFavorStatus(favorId, 'Claimed', this.auth.user()?.uid || '').subscribe({
      next: () => {
        setTimeout(() => {
          this.snackBar.open('Task claimed! 🎉', 'My Tasks', { duration: 4000 });
          if ('vibrate' in navigator) navigator.vibrate(10);
          // Track claim event
          const f = this.favors().find(fv => fv.id === favorId);
          if (f) this.analytics.taskClaimed({ taskId: favorId, category: f.category, pay: f.pay });
          this.claimingId.set(null);
          this.loadFavors();
        }, 450);
      },
      error: () => {
        this.claimingId.set(null);
      }
    });
  }

  private readonly categoryEmojis = CATEGORY_EMOJI_MAP;

  getCategoryEmoji(cat: string): string {
    return this.categoryEmojis[cat] || '📌';
  }
}
