import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  template: `
    <div class="max-w-2xl mx-auto p-4 sm:p-6">
      <div class="mb-6">
        <h1 class="text-3xl font-bold tracking-tight text-slate-900">My Stats</h1>
        <p class="text-slate-500 mt-1 text-sm">Track your earnings and performance</p>
      </div>

      @if (loading()) {
        <div class="flex justify-center p-12">
          <mat-icon class="animate-spin text-slate-400">refresh</mat-icon>
        </div>
      } @else if (stats()) {
        <!-- Stats Cards Grid -->
        <div class="grid grid-cols-2 gap-3 mb-4">
          <!-- Total Earnings -->
          <div class="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white shadow-md">
            <div class="text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-1">Earnings</div>
            <div class="text-2xl font-extrabold">{{ '$' + (stats()!.totalEarnings || 0) }}</div>
            <div class="text-emerald-200 text-xs mt-1">All time</div>
          </div>
          <!-- Tasks Completed -->
          <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <div class="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Completed</div>
            <div class="text-2xl font-extrabold text-slate-900">{{ stats()!.tasksCompleted }}</div>
            <div class="text-slate-400 text-xs mt-1">tasks as helper</div>
          </div>
          <!-- Avg Rating -->
          <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <div class="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Rating</div>
            <div class="flex items-center gap-1.5">
              <span class="text-2xl font-extrabold text-slate-900">{{ stats()!.avgRating ? stats()!.avgRating!.toFixed(1) : '—' }}</span>
              @if (stats()!.avgRating) {
                <span class="text-amber-400 text-lg">⭐</span>
              }
            </div>
            <div class="text-slate-400 text-xs mt-1">{{ stats()!.totalRatings }} review{{ stats()!.totalRatings !== 1 ? 's' : '' }}</div>
          </div>
          <!-- Tasks Posted -->
          <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <div class="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Posted</div>
            <div class="text-2xl font-extrabold text-slate-900">{{ stats()!.tasksPosted }}</div>
            <div class="text-slate-400 text-xs mt-1">tasks created</div>
          </div>
        </div>

        <!-- Top Category + Active Tasks Row -->
        <div class="flex items-center gap-3 mb-4">
          @if (stats()!.topCategory) {
            <div class="flex-1 bg-indigo-50 rounded-xl px-4 py-3 border border-indigo-100">
              <div class="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Top Skill</div>
              <div class="text-sm font-bold text-indigo-700 mt-0.5">🏆 {{ stats()!.topCategory }}</div>
            </div>
          }
          @if (stats()!.activeTasks > 0) {
            <div class="flex-1 bg-amber-50 rounded-xl px-4 py-3 border border-amber-100">
              <div class="text-xs font-semibold text-amber-400 uppercase tracking-wider">In Progress</div>
              <div class="text-sm font-bold text-amber-700 mt-0.5">🔥 {{ stats()!.activeTasks }} active</div>
            </div>
          }
          @if (stats()!.memberSince) {
            <div class="flex-1 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
              <div class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Member Since</div>
              <div class="text-sm font-bold text-slate-700 mt-0.5">{{ formatMemberSince(stats()!.memberSince!) }}</div>
            </div>
          }
        </div>

        <!-- Weekly Earnings Chart -->
        @if (stats()!.weeklyEarnings && getMaxWeeklyEarnings() > 0) {
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h3 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Weekly Earnings</h3>
            <div class="flex items-end gap-3 h-32">
              @for (week of stats()!.weeklyEarnings; track week.week) {
                <div class="flex-1 flex flex-col items-center gap-1">
                  <span class="text-xs font-bold text-slate-900">{{ '$' + week.earnings }}</span>
                  <div class="w-full rounded-t-lg transition-all duration-500 min-h-[4px]"
                    [style.height.%]="getBarHeight(week.earnings)"
                    [class]="week.earnings > 0 ? 'bg-gradient-to-t from-emerald-600 to-emerald-400' : 'bg-slate-100'">
                  </div>
                  <span class="text-[10px] text-slate-400 font-medium">{{ week.week }}</span>
                  @if (week.tasks > 0) {
                    <span class="text-[10px] text-slate-400">{{ week.tasks }} gig{{ week.tasks > 1 ? 's' : '' }}</span>
                  }
                </div>
              }
            </div>
          </div>
        } @else {
          <!-- Empty state -->
          <div class="bg-gradient-to-b from-indigo-50 to-white rounded-2xl border border-indigo-100 p-8 text-center">
            <div class="text-5xl mb-4">📊</div>
            <h3 class="text-xl font-bold text-slate-900 mb-2">Start Earning</h3>
            <p class="text-slate-500 text-sm mb-5">Claim your first task to see earnings and stats here!</p>
            <a routerLink="/"
              class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-all">
              <mat-icon class="text-[18px] h-[18px] w-[18px]">explore</mat-icon>
              Browse Available Tasks
            </a>
          </div>
        }
      }
    </div>
  `
})
export class StatsComponent implements OnInit {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  auth = inject(AuthService);

  loading = signal(true);
  stats = signal<{
    totalEarnings: number;
    tasksCompleted: number;
    tasksPosted: number;
    activeTasks: number;
    avgRating: number | null;
    topCategory: string | null;
    weeklyEarnings: { week: string; earnings: number; tasks: number }[];
    memberSince: string | null;
    totalRatings: number;
  } | null>(null);

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const uid = this.auth.user()?.uid;
      if (uid) {
        this.http.get<any>(`/api/users/${uid}/stats`).subscribe({
          next: (data) => {
            this.stats.set(data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      } else {
        this.loading.set(false);
      }
    } else {
      this.loading.set(false);
    }
  }

  getMaxWeeklyEarnings(): number {
    if (!this.stats()?.weeklyEarnings) return 0;
    return Math.max(...this.stats()!.weeklyEarnings.map(w => w.earnings));
  }

  getBarHeight(earnings: number): number {
    const max = this.getMaxWeeklyEarnings();
    if (max === 0) return 5;
    return Math.max(5, (earnings / max) * 100);
  }

  formatMemberSince(dateStr: string): string {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }
}
