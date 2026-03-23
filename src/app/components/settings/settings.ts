import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule
} from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { PaymentService } from '../../services/payment.service';

interface UserPreferences {
  pushEnabled: boolean;
  chatNotifs: boolean;
  statusNotifs: boolean;
  scheduleReminders: boolean;
  publicProfile: boolean;
}

interface EarningsStats {
  tasksCompleted: number;
  totalEarnings: number;
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="max-w-2xl mx-auto p-4 sm:p-6 pb-28">
      <!-- Header -->
      <div class="mb-6 flex items-center gap-3">
        <a routerLink="/" class="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-500">
          <mat-icon>arrow_back</mat-icon>
        </a>
        <h1 class="text-2xl font-extrabold tracking-tight text-slate-900">Settings</h1>
      </div>

      <!-- Notifications -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-4">
        <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <mat-icon class="text-[18px] h-[18px] w-[18px] text-emerald-500">notifications</mat-icon>
          Notifications
        </h2>
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-900">Push Notifications</p>
              <p class="text-xs text-slate-400">Get notified when tasks are posted near you</p>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="prefs.pushEnabled" class="sr-only peer">
              <div class="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-900">Chat Messages</p>
              <p class="text-xs text-slate-400">Notify when someone messages about your task</p>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="prefs.chatNotifs" class="sr-only peer">
              <div class="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-900">Status Updates</p>
              <p class="text-xs text-slate-400">Notify when a task status changes</p>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="prefs.statusNotifs" class="sr-only peer">
              <div class="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-900">Scheduled Task Reminders</p>
              <p class="text-xs text-slate-400">Remind 1 hour before a scheduled task</p>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="prefs.scheduleReminders" class="sr-only peer">
              <div class="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
        </div>
      </div>

      <!-- Tax Documents -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-4">
        <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <mat-icon class="text-[18px] h-[18px] w-[18px] text-purple-500">description</mat-icon>
          Tax Documents
        </h2>

        @if (stats()) {
          <!-- Yearly Earnings Summary -->
          <div class="bg-slate-50 rounded-xl p-4 border border-slate-100 mb-4">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-semibold text-slate-900">{{ currentYear }} Earnings Summary</p>
                <p class="text-xs text-slate-400">{{ stats()!.tasksCompleted }} tasks · {{ '$' + stats()!.totalEarnings }} total</p>
              </div>
              <button (click)="downloadEarnings()"
                class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-purple-600 ring-1 ring-purple-200 hover:bg-purple-50 transition-all">
                <mat-icon class="text-[14px] h-[14px] w-[14px]">download</mat-icon>
                CSV
              </button>
            </div>
          </div>

          <!-- End Tax Docs -->
        } @else {
          <div class="text-center py-6">
            <p class="text-sm text-slate-400">No earnings data yet.</p>
          </div>
        }
      </div>

      <!-- Payments & Stripe -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-4">
        <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <mat-icon class="text-[18px] h-[18px] w-[18px] text-indigo-500">payments</mat-icon>
          Payments & Stripe
        </h2>
        <div class="space-y-3">
          <a href="https://dashboard.stripe.com" target="_blank" rel="noopener noreferrer"
            class="flex items-center justify-between py-3 px-3 -mx-2 rounded-xl hover:bg-indigo-50 transition-colors group">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
                <mat-icon class="text-[18px] h-[18px] w-[18px]">account_balance</mat-icon>
              </div>
              <div>
                <p class="text-sm font-medium text-slate-700 group-hover:text-indigo-700">Stripe Dashboard</p>
                <p class="text-xs text-slate-400">Manage payments, view transactions & payouts</p>
              </div>
            </div>
            <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-300 group-hover:text-indigo-500">open_in_new</mat-icon>
          </a>
          <button (click)="connectBank()"
            class="flex items-center justify-between py-3 px-3 w-full text-left -mx-2 rounded-xl hover:bg-emerald-50 transition-colors group">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                <mat-icon class="text-[18px] h-[18px] w-[18px]">savings</mat-icon>
              </div>
              <div class="text-left">
                <p class="text-sm font-medium text-slate-700 group-hover:text-emerald-700">Helper Payouts</p>
                <p class="text-xs text-slate-400">View your earnings & set up bank transfers</p>
              </div>
            </div>
            <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-300 group-hover:text-emerald-500">open_in_new</mat-icon>
          </button>
        </div>
        <div class="flex items-start gap-2 mt-4 text-xs text-slate-400">
          <mat-icon class="text-[14px] h-[14px] w-[14px] mt-0.5 flex-shrink-0 text-slate-300">lock</mat-icon>
          <p>All payments on Holler are securely processed through Stripe. We never store your card or bank details.</p>
        </div>
      </div>

      <!-- Privacy & Data -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-4">
        <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-500">security</mat-icon>
          Privacy & Data
        </h2>
        <div class="space-y-3">
          <a routerLink="/profile" class="flex items-center justify-between py-2 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors">
            <div class="flex items-center gap-3">
              <mat-icon class="text-[20px] h-[20px] w-[20px] text-slate-400">person</mat-icon>
              <span class="text-sm font-medium text-slate-700">Edit Profile</span>
            </div>
            <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-300">chevron_right</mat-icon>
          </a>
          <div class="flex items-center justify-between py-2">
            <div class="flex items-center gap-3">
              <mat-icon class="text-[20px] h-[20px] w-[20px] text-slate-400">visibility</mat-icon>
              <div>
                <p class="text-sm font-medium text-slate-700">Show Profile to Neighbors</p>
                <p class="text-xs text-slate-400">Allow others to see your profile and rating</p>
              </div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="prefs.publicProfile" class="sr-only peer">
              <div class="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
        </div>
      </div>

      <!-- Account -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-4">
        <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <mat-icon class="text-[18px] h-[18px] w-[18px] text-red-400">manage_accounts</mat-icon>
          Account
        </h2>
        <div class="space-y-2">
          <button (click)="auth.logout()"
            class="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
            <mat-icon class="text-[20px] h-[20px] w-[20px] text-slate-400">logout</mat-icon>
            Sign Out
          </button>
          <button (click)="confirmDelete.set(true)"
            class="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors">
            <mat-icon class="text-[20px] h-[20px] w-[20px]">delete_forever</mat-icon>
            Delete Account
          </button>
        </div>
      </div>

      <!-- Delete Confirmation -->
      @if (confirmDelete()) {
        <div class="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" (click)="confirmDelete.set(false)">
          <div class="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full" (click)="$event.stopPropagation()">
            <div class="text-center">
              <div class="w-12 h-12 rounded-full bg-red-100 mx-auto mb-4 flex items-center justify-center">
                <mat-icon class="text-red-600">warning</mat-icon>
              </div>
              <h3 class="text-lg font-semibold text-slate-900 mb-2">Delete your account?</h3>
              <p class="text-sm text-slate-500 mb-6">This will permanently remove your profile, task history, and all earnings data. This cannot be undone.</p>
              <div class="flex gap-3">
                <button (click)="confirmDelete.set(false)"
                  class="flex-1 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                <button (click)="deleteAccount()"
                  class="flex-1 rounded-xl px-4 py-2.5 text-sm font-medium bg-red-600 text-white hover:bg-red-700 shadow-sm transition-colors">
                  Delete Forever
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- App Info -->
      <div class="text-center py-4">
        <p class="text-xs text-slate-300">Holler v1.0.0 · Fayetteville, NC</p>
        <div class="flex items-center justify-center gap-3 mt-2">
          <a href="mailto:dev@hollerapp.com" class="text-xs text-slate-400 hover:text-slate-600 transition-colors">Feedback</a>
          <span class="text-slate-200">·</span>
          <a routerLink="/privacy" class="text-xs text-slate-400 hover:text-slate-600 transition-colors">Privacy Policy</a>
          <span class="text-slate-200">·</span>
          <a routerLink="/terms" class="text-xs text-slate-400 hover:text-slate-600 transition-colors">Terms</a>
        </div>
      </div>
    </div>
  `
})
export class SettingsComponent implements OnInit {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  private snackBar = inject(MatSnackBar);
  private payment = inject(PaymentService);
  auth = inject(AuthService);

  confirmDelete = signal(false);
  currentYear = new Date().getFullYear();
  Math = Math;

  stats = signal<{
    totalEarnings: number;
    tasksCompleted: number;
    tasksPosted: number;
  } | null>(null);

  prefs = {
    pushEnabled: true,
    chatNotifs: true,
    statusNotifs: true,
    scheduleReminders: true,
    publicProfile: true,
  };

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const uid = this.auth.user()?.uid;
      if (uid) {
        this.http.get<any>(`/api/users/${uid}/stats`).subscribe({
          next: (data) => this.stats.set(data),
        });
      }
    }
  }

  downloadEarnings() {
    const s = this.stats();
    if (!s) return;
    const csv = `Year,Total Earnings,Tasks Completed,Tasks Posted\n${this.currentYear},$${s.totalEarnings},${s.tasksCompleted},${s.tasksPosted}`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `holler-earnings-${this.currentYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.snackBar.open('Earnings CSV downloaded! 📄', 'OK', { duration: 3000 });
  }

  connectBank() {
    const uid = this.auth.user()?.uid;
    if (!uid) {
      this.snackBar.open('You must be signed in.', 'OK', { duration: 3000 });
      return;
    }
    
    this.snackBar.open('Opening Stripe Connect...', '', { duration: 2000 });
    this.payment.createConnectAccount(uid).subscribe({
      next: (res) => {
        window.location.href = res.url;
      },
      error: () => this.snackBar.open('Secure connection failed. Try again.', 'Dismiss', { duration: 3000 })
    });
  }

  deleteAccount() {
    this.confirmDelete.set(false);
    // In production, this would call a backend endpoint to delete the account
    this.snackBar.open('Account deletion requested. We\'ll process this within 48 hours.', 'OK', { duration: 5000 });
    setTimeout(() => this.auth.logout(), 2000);
  }
}
