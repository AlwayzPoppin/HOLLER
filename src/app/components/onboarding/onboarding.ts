import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { trigger, transition, style, animate, query, group, animateChild } from '@angular/animations';

type OnboardingStep = 'welcome' | 'phone' | 'profile' | 'photo' | 'role' | 'helper-safety' | 'permissions' | 'final';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule],
  animations: [
    trigger('stepChange', [
      transition(':increment', [
        group([
          query(':leave', [
            style({ position: 'absolute', top: 0, left: 0, right: 0, opacity: 1, transform: 'translateX(0)' }),
            animate('280ms cubic-bezier(0.4, 0, 1, 1)', style({ opacity: 0, transform: 'translateX(-60px)' })),
          ], { optional: true }),
          query(':enter', [
            style({ opacity: 0, transform: 'translateX(60px)' }),
            animate('380ms 100ms cubic-bezier(0, 0, 0.2, 1)', style({ opacity: 1, transform: 'translateX(0)' })),
          ], { optional: true }),
        ]),
      ]),
      transition(':decrement', [
        group([
          query(':leave', [
            style({ position: 'absolute', top: 0, left: 0, right: 0, opacity: 1, transform: 'translateX(0)' }),
            animate('280ms cubic-bezier(0.4, 0, 1, 1)', style({ opacity: 0, transform: 'translateX(60px)' })),
          ], { optional: true }),
          query(':enter', [
            style({ opacity: 0, transform: 'translateX(-60px)' }),
            animate('380ms 100ms cubic-bezier(0, 0, 0.2, 1)', style({ opacity: 1, transform: 'translateX(0)' })),
          ], { optional: true }),
        ]),
      ]),
    ]),
  ],
  template: `
    <div class="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden safe-area-inset">
      
      <!-- Progress Indicator -->
      <div class="w-full max-w-lg mb-12">
        <div class="flex justify-between items-center mb-4 px-2">
          <span class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Step {{ currentStepIndex() + 1 }} of {{ steps.length }}</span>
          <span class="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">{{ currentProgress() }}% Complete</span>
        </div>
        <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]" [style.width.%]="currentProgress()"></div>
        </div>
      </div>

      <div class="w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 p-8 sm:p-10 relative overflow-hidden min-h-[520px] border border-slate-100"
        [@stepChange]="currentStepIndex()">
        
        <!-- STEP 1: WELCOME -->
        @if (step() === 'welcome') {
        <div class="flex-1 flex flex-col onboarding-step">
          <div class="w-24 h-24 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-3xl flex items-center justify-center text-5xl mb-8 mx-auto shadow-sm welcome-emoji">
            👋
          </div>
          <div class="text-center mb-8">
            <h1 class="text-3xl sm:text-4xl font-black text-slate-900 mb-4 tracking-tight leading-tight">Welcome to Holler</h1>
            <p class="text-slate-500 text-lg leading-relaxed px-4">
              The neighborhood marketplace built specifically for <strong>Fayetteville</strong>.
            </p>
          </div>
          <div class="space-y-4 mb-10">
            <div class="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div class="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-emerald-600">
                <mat-icon>shield</mat-icon>
              </div>
              <div class="flex-1">
                <h4 class="text-sm font-bold text-slate-800">Trusted Neighbors</h4>
                <p class="text-xs text-slate-500">Every user is verified by phone and community feedback.</p>
              </div>
            </div>
            <div class="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div class="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-blue-600">
                <mat-icon>location_on</mat-icon>
              </div>
              <div class="flex-1">
                <h4 class="text-sm font-bold text-slate-800">Hyper-Local</h4>
                <p class="text-xs text-slate-500">Find help or gigs right in your own neighborhood.</p>
              </div>
            </div>
          </div>
          <button (click)="nextStep()" 
            class="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all active:scale-[0.98] hover:shadow-xl">
            Let's Get Started
          </button>
        </div>
        }

        <!-- STEP 2: PHONE -->
        @if (step() === 'phone') {
        <div class="flex-1 flex flex-col onboarding-step">
          <button (click)="prevStep()" class="w-10 h-10 -ml-2 mb-6 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <h2 class="text-2xl font-black text-slate-900 mb-2">Keep Holler Safe</h2>
          <p class="text-slate-500 mb-8">Phone verification keeps our community free of bots and trolls.</p>
          
          <div class="flex-1">
            <label class="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Phone Number</label>
            <div class="relative group">
              <div class="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                <mat-icon>phone</mat-icon>
              </div>
              <input type="tel" [(ngModel)]="phone" placeholder="(910) 000-0000"
                class="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-slate-100 focus:border-emerald-500 focus:ring-0 outline-none font-bold text-lg transition-all">
            </div>
            <p class="text-[10px] text-slate-400 mt-4 leading-relaxed">
              We'll send a 4-digit code to verify your account. Rates may apply.
            </p>
          </div>

          <button (click)="nextStep()" [disabled]="!phone()"
            class="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:grayscale hover:shadow-xl">
            Continue
          </button>
        </div>
        }

        <!-- STEP 3: PROFILE -->
        @if (step() === 'profile') {
        <div class="flex-1 flex flex-col onboarding-step">
          <button (click)="prevStep()" class="w-10 h-10 -ml-2 mb-6 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <h2 class="text-2xl font-black text-slate-900 mb-2">Who are you?</h2>
          <p class="text-slate-500 mb-8">This helps your neighbors recognize and trust you.</p>
          
          <div class="flex-1 space-y-6">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">First Name</label>
                <input type="text" [(ngModel)]="firstName" placeholder="Michael"
                  class="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-100 focus:border-emerald-500 outline-none font-bold transition-all">
              </div>
              <div>
                <label class="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Last Initial</label>
                <input type="text" [(ngModel)]="lastInitial" maxlength="1" placeholder="W"
                  class="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-100 focus:border-emerald-500 outline-none font-bold transition-all uppercase text-center">
              </div>
            </div>

            <div>
              <label class="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Your Neighborhood</label>
              <select [(ngModel)]="neighborhood" 
                class="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-100 focus:border-emerald-500 outline-none font-bold transition-all bg-white appearance-none">
                <option value="" disabled>Select neighborhood...</option>
                @for (n of neighborhoods; track n) {
                  <option [value]="n">{{ n }}</option>
                }
              </select>
            </div>
          </div>

          <button (click)="nextStep()" [disabled]="!firstName() || !neighborhood()"
            class="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all disabled:opacity-50 hover:shadow-xl">
            Continue
          </button>
        </div>
        }

        <!-- STEP 4: PHOTO -->
        @if (step() === 'photo') {
        <div class="flex-1 flex flex-col text-center onboarding-step">
          <button (click)="prevStep()" class="w-10 h-10 -ml-2 mb-2 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 self-start transition-colors">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="relative w-32 h-32 mx-auto mb-8">
            <div class="w-full h-full rounded-[2rem] bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400">
               <mat-icon class="text-4xl">person_add</mat-icon>
            </div>
            <div class="absolute -bottom-2 -right-2 w-10 h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-lg cursor-pointer hover:scale-110 transition-transform">
              <mat-icon class="text-sm">add</mat-icon>
            </div>
          </div>
          <h2 class="text-2xl font-black text-slate-900 mb-2">Show your face</h2>
          <p class="text-slate-500 mb-10 leading-relaxed px-4">
            Neighbors are 3x more likely to work with someone they can recognize. 
          </p>

          <div class="flex-1"></div>
          
          <div class="space-y-4">
            <button (click)="nextStep()" 
              class="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all hover:shadow-xl">
              Upload Photo
            </button>
            <button (click)="nextStep()" class="text-slate-400 font-bold hover:text-slate-600 transition-colors">
              I'll do this later
            </button>
          </div>
        </div>
        }

        <!-- STEP 5: ROLE -->
        @if (step() === 'role') {
        <div class="flex-1 flex flex-col onboarding-step">
          <button (click)="prevStep()" class="w-10 h-10 -ml-2 mb-6 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <h2 class="text-2xl font-black text-slate-900 mb-2">What's your goal?</h2>
          <p class="text-slate-500 mb-8">How do you plan to use Holler?</p>
          
          <div class="flex-1 space-y-4">
            <div (click)="role.set('asker')" 
              class="group cursor-pointer p-5 rounded-3xl border-2 transition-all duration-300"
              [class]="role() === 'asker' ? 'border-indigo-500 bg-indigo-50 scale-[1.02]' : 'border-slate-100 hover:border-slate-200 bg-white'">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-indigo-600">
                  <mat-icon>home</mat-icon>
                </div>
                <div class="flex-1">
                  <h4 class="font-black text-slate-900">I want to hire help</h4>
                  <p class="text-xs text-slate-500">I have tasks that need doing.</p>
                </div>
                @if (role() === 'asker') {
                <div class="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center animate-scaleIn">
                   <mat-icon class="text-white text-xs">check</mat-icon>
                </div>
                }
              </div>
            </div>

            <div (click)="role.set('doer')" 
              class="group cursor-pointer p-5 rounded-3xl border-2 transition-all duration-300"
              [class]="role() === 'doer' ? 'border-emerald-500 bg-emerald-50 scale-[1.02]' : 'border-slate-100 hover:border-slate-200 bg-white'">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-emerald-600">
                  <mat-icon>engineering</mat-icon>
                </div>
                <div class="flex-1">
                  <h4 class="font-black text-slate-900">I want to earn money</h4>
                  <p class="text-xs text-slate-500">I have skills to offer neighbors.</p>
                </div>
                @if (role() === 'doer') {
                <div class="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center animate-scaleIn">
                   <mat-icon class="text-white text-xs">check</mat-icon>
                </div>
                }
              </div>
            </div>

            <div (click)="role.set('both')" 
              class="group cursor-pointer p-5 rounded-3xl border-2 transition-all duration-300"
              [class]="role() === 'both' ? 'border-purple-500 bg-purple-50 scale-[1.02]' : 'border-slate-100 hover:border-slate-200 bg-white'">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-purple-600">
                  <mat-icon>auto_awesome</mat-icon>
                </div>
                <div class="flex-1">
                  <h4 class="font-black text-slate-900">A bit of both!</h4>
                  <p class="text-xs text-slate-500">I want the full community experience.</p>
                </div>
                @if (role() === 'both') {
                <div class="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center animate-scaleIn">
                   <mat-icon class="text-white text-xs">check</mat-icon>
                </div>
                }
              </div>
            </div>
          </div>

          <button (click)="nextStep()" 
            class="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg shadow-lg hover:bg-black transition-all hover:shadow-xl">
            Continue
          </button>
        </div>
        }

        <!-- STEP 6: HELPER SAFETY (Briefing) -->
        @if (step() === 'helper-safety') {
        <div class="flex-1 flex flex-col onboarding-step">
          <button (click)="prevStep()" class="w-10 h-10 -ml-2 mb-6 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <h2 class="text-2xl font-black text-slate-900 mb-2">Helping Safely</h2>
          <p class="text-slate-500 mb-8 font-medium">As a helper, you agree to follow the community trust guidelines.</p>
          
          <div class="flex-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
            <div class="flex gap-4">
              <span class="text-2xl">📸</span>
              <div>
                <h4 class="text-sm font-bold text-slate-800 mb-1">Before & After Photos</h4>
                <p class="text-xs text-slate-500 leading-relaxed">Always upload a photo of the completed work to ensure you get paid promptly.</p>
              </div>
            </div>
            <div class="flex gap-4">
              <span class="text-2xl">🏠</span>
              <div>
                <h4 class="text-sm font-bold text-slate-800 mb-1">Respect Boundaries</h4>
                <p class="text-xs text-slate-500 leading-relaxed">For many outdoor tasks, you won't need to enter the home. Respect neighbor privacy.</p>
              </div>
            </div>
            <div class="flex gap-4">
              <span class="text-2xl">🛡️</span>
              <div>
                <h4 class="text-sm font-bold text-slate-800 mb-1">Earned Badges</h4>
                <p class="text-xs text-slate-500 leading-relaxed">Complete 3 gigs to earn the "Trusted Helper" badge and unlock more opportunities.</p>
              </div>
            </div>
          </div>

          <button (click)="nextStep()" 
            class="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all hover:shadow-xl">
            I Agree, Let's Go
          </button>
        </div>
        }

        <!-- STEP 7: PERMISSIONS -->
        @if (step() === 'permissions') {
        <div class="flex-1 flex flex-col text-center onboarding-step">
          <button (click)="prevStep()" class="w-10 h-10 -ml-2 mb-6 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 self-start transition-colors">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner shadow-blue-200/50">
             <mat-icon class="text-3xl">notifications_active</mat-icon>
          </div>
          <h2 class="text-2xl font-black text-slate-900 mb-2">Stay in the Loop</h2>
          <p class="text-slate-500 mb-10 px-4">
            We'll only notify you about gig updates and new tasks in <strong>{{ neighborhood() || 'your area' }}</strong>. No spam.
          </p>

          <div class="flex-1 space-y-4">
            <div class="flex items-center justify-between p-5 rounded-[2rem] bg-slate-50 border border-slate-100 group">
              <div class="flex items-center gap-3">
                <mat-icon class="text-slate-400 group-hover:text-blue-500 transition-colors">notifications</mat-icon>
                <span class="text-sm font-bold text-slate-700">Push Notifications</span>
              </div>
              <div class="w-12 h-6 bg-slate-200 rounded-full relative p-1 cursor-pointer">
                <div class="w-4 h-4 bg-white rounded-full shadow-sm"></div>
              </div>
            </div>
            <div class="flex items-center justify-between p-5 rounded-[2rem] bg-slate-50 border border-slate-100 group">
              <div class="flex items-center gap-3">
                <mat-icon class="text-slate-400 group-hover:text-emerald-500 transition-colors">location_on</mat-icon>
                <span class="text-sm font-bold text-slate-700">Location Services</span>
              </div>
              <div class="w-12 h-6 bg-slate-200 rounded-full relative p-1 cursor-pointer">
                <div class="w-4 h-4 bg-white rounded-full shadow-sm"></div>
              </div>
            </div>
          </div>

          <button (click)="nextStep()" 
            class="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all mt-8 hover:shadow-xl">
            Continue
          </button>
        </div>
        }

        <!-- STEP 8: FINAL / SUCCESS -->
        @if (step() === 'final') {
        <div class="flex-1 flex flex-col text-center onboarding-step">
          <div class="relative w-32 h-32 mx-auto mb-8">
             <div class="w-full h-full rounded-[2rem] bg-emerald-100 flex items-center justify-center text-5xl confetti-pop">
               🎉
             </div>
             <div class="absolute -top-2 -right-2 w-10 h-10 bg-white shadow-lg rounded-full flex items-center justify-center text-emerald-600 animate-bounce">
                <mat-icon>check_circle</mat-icon>
             </div>
          </div>
          <h2 class="text-3xl font-black text-slate-900 mb-2 mt-4 tracking-tight">You're In, {{ firstName() }}!</h2>
          <p class="text-slate-500 mb-8 px-4 leading-relaxed">
            Your profile is ready. You've already earned your first trust badges:
          </p>
          
          <div class="flex-1">
            <div class="flex flex-wrap justify-center gap-2 mb-8">
              <span class="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full ring-1 ring-blue-200 shadow-sm badge-pop" style="animation-delay: 200ms">
                <mat-icon class="text-xs">phone_iphone</mat-icon> Phone Verified
              </span>
              <span class="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full ring-1 ring-indigo-200 shadow-sm badge-pop" style="animation-delay: 400ms">
                <mat-icon class="text-xs">mail</mat-icon> Email Verified
              </span>
              <span class="inline-flex items-center gap-1 bg-slate-50 text-slate-700 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full ring-1 ring-slate-200 shadow-sm badge-pop" style="animation-delay: 600ms">
                <mat-icon class="text-xs">location_on</mat-icon> Fayetteville Local
              </span>
            </div>
            
            <p class="text-xs text-slate-400 italic mb-8">"Welcome to the neighborhood!" — Holler Team</p>
          </div>

          <button (click)="finish()" 
            class="w-full py-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-emerald-200 hover:from-emerald-700 hover:to-teal-700 transition-all hover:scale-[1.02] active:scale-[0.98] hover:shadow-2xl">
            Go to Dashboard
          </button>
        </div>
        }

      </div>

      <!-- Footer Branding -->
      <div class="mt-8 flex items-center gap-2 opacity-50">
        <div class="w-6 h-6 rounded-lg bg-emerald-600 flex items-center justify-center text-white p-1">
          <mat-icon class="text-[12px] h-[12px] w-[12px]">favorite</mat-icon>
        </div>
        <span class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Holler Fayetteville</span>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .onboarding-step { min-height: 460px; }
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }

    /* Welcome emoji pulse */
    .welcome-emoji {
      animation: gentlePulse 2s ease-in-out infinite;
    }
    @keyframes gentlePulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.05); }
    }

    /* Role selection check pop-in */
    .animate-scaleIn {
      animation: scaleIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes scaleIn {
      from { transform: scale(0); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    /* Badge stagger pop */
    .badge-pop {
      opacity: 0;
      animation: badgePop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    }
    @keyframes badgePop {
      from { opacity: 0; transform: scale(0.7) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* Confetti emoji entrance */
    .confetti-pop {
      animation: confettiPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes confettiPop {
      from { transform: scale(0.5) rotate(-10deg); opacity: 0; }
      to { transform: scale(1) rotate(0deg); opacity: 1; }
    }
  `]
})
export class OnboardingComponent {
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private router = inject(Router);

  neighborhoods = ['Haymount', 'Terry Sanford', 'Westover', 'Pine Forest', 'Cape Fear', 'Cliffdale', 'E.E. Smith'];
  steps: OnboardingStep[] = ['welcome', 'phone', 'profile', 'photo', 'role', 'helper-safety', 'permissions', 'final'];
  step = signal<OnboardingStep>('welcome');
  currentStepIndex = computed(() => this.steps.indexOf(this.step()));
  currentProgress = computed(() => Math.round(((this.currentStepIndex() + 1) / this.steps.length) * 100));

  // Data state
  phone = signal('');
  firstName = signal('');
  lastInitial = signal('');
  neighborhood = signal('');
  role = signal<'asker' | 'doer' | 'both'>('asker');

  nextStep() {
    // If the user chooses only 'asker', skip the helper safety step
    if (this.step() === 'role' && this.role() === 'asker') {
      this.step.set('permissions');
      return;
    }

    const idx = this.currentStepIndex();
    if (idx < this.steps.length - 1) {
      this.step.set(this.steps[idx + 1]);
    } else {
      this.finish();
    }
  }

  prevStep() {
    // If we're on permissions and role was asker, go back to role (skipping helper-safety)
    if (this.step() === 'permissions' && this.role() === 'asker') {
      this.step.set('role');
      return;
    }

    const idx = this.currentStepIndex();
    if (idx > 0) {
      this.step.set(this.steps[idx - 1]);
    }
  }

  async finish() {
    const user = this.auth.user();
    if (!user) return;

    try {
      const dbUser = await this.api.updateProfile(user.uid, {
        name: `${this.firstName()} ${this.lastInitial()}.`.trim(),
        neighborhood: this.neighborhood(),
        phoneNumber: this.phone(),
        isProfessional: this.role() === 'doer' || this.role() === 'both',
        hasCompletedOnboarding: true
      }).toPromise();
      
      // Update the auth signal so guards know we are done
      this.auth.user.set({
        ...user,
        hasCompletedOnboarding: true
      });

      this.router.navigate(['/']);
    } catch (err) {
      console.error('Failed to finish onboarding:', err);
    }
  }
}
