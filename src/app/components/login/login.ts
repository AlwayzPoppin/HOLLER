import { Component, inject, signal, effect, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 flex items-center justify-center p-4 relative overflow-hidden">
      <!-- Decorative blurs -->
      <div class="absolute top-1/4 -left-20 w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl"></div>
      <div class="absolute bottom-1/4 -right-20 w-72 h-72 bg-teal-500/15 rounded-full blur-3xl"></div>

      <div class="w-full max-w-md relative z-10">
        <!-- Logo & Tagline -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center gap-3 mb-3">
            <img src="icons/holler-logo.jpg" alt="Holler" class="w-16 h-16 rounded-2xl shadow-lg shadow-emerald-900/50 object-cover ring-2 ring-white/10" />
            <h1 class="text-4xl font-extrabold text-white tracking-tight">Holler</h1>
          </div>
          <p class="text-emerald-300 font-medium">Fayetteville's Local Gig Marketplace</p>
          <p class="text-slate-400 text-sm mt-1">Get things done by your neighbors.</p>
        </div>

        <!-- How It Works Carousel -->
        <div class="mb-6">
          <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-5 ring-1 ring-white/10 relative overflow-hidden min-h-[120px]">
            @for (slide of carouselSlides; track slide.title; let i = $index) {
              <div class="transition-all duration-500 ease-in-out"
                [class]="activeSlide() === i ? 'opacity-100 translate-y-0' : 'opacity-0 absolute inset-0 p-5 translate-y-4 pointer-events-none'"
                [style.position]="activeSlide() === i ? 'relative' : 'absolute'">
                <div class="text-center">
                  <span class="text-4xl mb-2 block">{{ slide.icon }}</span>
                  <h3 class="text-white font-bold text-lg">{{ slide.title }}</h3>
                  <p class="text-emerald-200 text-sm mt-1">{{ slide.description }}</p>
                </div>
              </div>
            }
          </div>
          <!-- Dot indicators -->
          <div class="flex justify-center gap-2 mt-3">
            @for (slide of carouselSlides; track slide.title; let i = $index) {
              <button (click)="activeSlide.set(i); resetCarouselTimer()"
                class="w-2.5 h-2.5 rounded-full transition-all duration-300"
                [class]="activeSlide() === i ? 'bg-emerald-400 w-6' : 'bg-white/30 hover:bg-white/50'">
              </button>
            }
          </div>
        </div>

        <!-- Card -->
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 p-8">
          <h2 class="text-xl font-semibold text-slate-900 mb-6 text-center">
            {{ mode() === 'login' ? 'Welcome back' : 'Join the community' }}
          </h2>

          <!-- Google Sign-In -->
          <button (click)="googleSignIn()" [disabled]="submitting()"
            class="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors mb-6 disabled:opacity-50">
            <svg class="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <div class="relative mb-6">
            <div class="absolute inset-0 flex items-center"><div class="w-full border-t border-slate-200"></div></div>
            <div class="relative flex justify-center text-sm"><span class="bg-white px-4 text-slate-400">or</span></div>
          </div>

          <!-- Email Form -->
          <form (ngSubmit)="emailSubmit()" class="space-y-4">
            @if (mode() === 'signup') {
              <div>
                <label for="name" class="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
                <input id="name" type="text" [(ngModel)]="name" name="name" required
                  class="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 shadow-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all"
                  placeholder="Your name">
              </div>
            }
            <div>
              <label for="email" class="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input id="email" type="email" [(ngModel)]="email" name="email" required
                class="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 shadow-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all"
                placeholder="you&#64;example.com">
            </div>
            <div>
              <label for="password" class="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <input id="password" type="password" [(ngModel)]="password" name="password" required minlength="6"
                class="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 shadow-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all"
                placeholder="Minimum 6 characters">
            </div>
            <button type="submit" [disabled]="submitting()"
              class="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all disabled:opacity-50">
              @if (submitting()) {
                <mat-icon class="animate-spin text-[18px] h-[18px] w-[18px]">refresh</mat-icon>
              } @else {
                {{ mode() === 'login' ? 'Sign in' : 'Create account' }}
              }
            </button>
          </form>

          @if (errorMsg()) {
            <div class="mt-4 p-3 bg-red-50 rounded-xl border border-red-100 text-sm text-red-700">
              {{ errorMsg() }}
            </div>
          }

          <div class="mt-6 text-center text-sm text-slate-500">
            @if (mode() === 'login') {
              Don't have an account?
              <button (click)="mode.set('signup')" class="font-medium text-emerald-600 hover:text-emerald-700 ml-1">Sign up</button>
            } @else {
              Already have an account?
              <button (click)="mode.set('login')" class="font-medium text-emerald-600 hover:text-emerald-700 ml-1">Sign in</button>
            }
          </div>
        </div>

        <!-- Trust Footer -->
        <div class="mt-6 text-center">
          <p class="text-slate-500 text-xs">🛡️ Secure payments via Stripe · Powered by your neighbors</p>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent implements OnDestroy {
  private auth = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private analytics = inject(AnalyticsService);

  mode = signal<'login' | 'signup'>('login');
  submitting = signal(false);
  errorMsg = signal('');
  email = '';
  password = '';
  name = '';

  // --- Carousel ---
  activeSlide = signal(0);
  carouselSlides = [
    { icon: '📋', title: 'Just Holler.', description: 'Post a task — lawn care, pet sitting, handyman — and let your neighbors come to you.' },
    { icon: '🤝', title: 'Neighbors Helping Neighbors', description: 'Local helpers claim your task and chat in real-time to coordinate every detail.' },
    { icon: '🛡️', title: 'Secure & Verified', description: 'Pay safely through Stripe. Every helper earns a verified badge through community reviews.' },
  ];
  private carouselTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Auto-redirect if user is already logged in
    effect(() => {
      if (!this.auth.loading() && this.auth.isLoggedIn()) {
        this.router.navigate(['/']);
      }
    });

    // Auto-advance carousel every 4 seconds
    this.carouselTimer = setInterval(() => {
      this.activeSlide.update(i => (i + 1) % this.carouselSlides.length);
    }, 4000);
  }

  ngOnDestroy() {
    if (this.carouselTimer) clearInterval(this.carouselTimer);
  }

  resetCarouselTimer() {
    if (this.carouselTimer) clearInterval(this.carouselTimer);
    this.carouselTimer = setInterval(() => {
      this.activeSlide.update(i => (i + 1) % this.carouselSlides.length);
    }, 4000);
  }

  async googleSignIn() {
    this.submitting.set(true);
    this.errorMsg.set('');
    try {
      await this.auth.signInWithGoogle();
      this.analytics.login('google');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Google sign-in failed.';
      this.errorMsg.set(msg);
      this.submitting.set(false);
    }
  }

  async emailSubmit() {
    if (!this.email || !this.password) return;
    this.submitting.set(true);
    this.errorMsg.set('');
    try {
      if (this.mode() === 'signup') {
        await this.auth.signUpWithEmail(this.email, this.password, this.name || 'Favor User');
        this.analytics.signUp('email');
        this.snackBar.open('Account created! Welcome! 🎉', 'OK', { duration: 3000 });
      } else {
        await this.auth.signInWithEmail(this.email, this.password);
        this.analytics.login('email');
        this.snackBar.open('Welcome back! 👋', 'OK', { duration: 3000 });
      }
      this.router.navigate(['/']);
    } catch (e: unknown) {
      const code = (e as { code?: string })?.code || 'unknown';
      this.errorMsg.set(this.friendlyError(code));
    } finally {
      this.submitting.set(false);
    }
  }

  private friendlyError(code: string): string {
    const map: Record<string, string> = {
      'auth/user-not-found': 'No account found with that email.',
      'auth/wrong-password': 'Incorrect password.',
      'auth/invalid-credential': 'Invalid email or password.',
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/weak-password': 'Password must be at least 6 characters.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/popup-closed-by-user': 'Sign-in popup was closed.',
    };
    return map[code] || `Authentication error: ${code}`;
  }
}
