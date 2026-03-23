import { Component, inject, signal, computed, OnInit, PLATFORM_ID, effect } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { PaymentService } from '../../services/payment.service';
import { Favor } from '../../models/favor.model';
import { TimeAgoPipe } from '../../pipes/time-ago.pipe';
import { CATEGORIES } from '../../constants/categories';
import { TRUST_TAGS } from '../../constants/trust';

const STATUS_COLORS: Record<string, string> = {
  'Open': 'bg-green-50 text-green-700 ring-green-600/20',
  'Scheduled': 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  'Claimed': 'bg-blue-50 text-blue-700 ring-blue-600/20',
  'Check-in': 'bg-orange-50 text-orange-700 ring-orange-600/20',
  'Completed': 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'Paid': 'bg-purple-50 text-purple-700 ring-purple-600/20',
  'Cancelled': 'bg-red-50 text-red-700 ring-red-600/20',
};

const STATUS_ICONS: Record<string, string> = {
  'Open': 'public',
  'Scheduled': 'event',
  'Claimed': 'handshake',
  'Check-in': 'pin_drop',
  'Completed': 'check_circle',
  'Paid': 'payments',
  'Cancelled': 'cancel',
};

@Component({
  selector: 'app-my-favors',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, MatIconModule, MatSnackBarModule, TimeAgoPipe],
  template: `
    <div class="max-w-3xl mx-auto p-4 sm:p-6">
      <div class="mb-8">
        <h1 class="text-3xl font-bold tracking-tight text-slate-900">My Tasks</h1>
        <p class="text-slate-500 mt-1">Track your active and completed tasks</p>
      </div>

      <!-- Tabs -->
      <div class="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6">
        <button (click)="activeTab.set('active')"
          [class]="activeTab() === 'active' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'"
          class="flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all">
          Active
          @if (activeFavors().length > 0) {
            <span class="ml-1.5 inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">{{ activeFavors().length }}</span>
          }
        </button>
        <button (click)="activeTab.set('calendar')"
          [class]="activeTab() === 'calendar' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'"
          class="flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all">
          Calendar
          @if (scheduledFavors().length > 0) {
            <span class="ml-1.5 inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">{{ scheduledFavors().length }}</span>
          }
        </button>
        <button (click)="activeTab.set('completed')"
          [class]="activeTab() === 'completed' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'"
          class="flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all">
          Done
          @if (completedFavors().length > 0) {
            <span class="ml-1.5 inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-600">{{ completedFavors().length }}</span>
          }
        </button>
      </div>

      <!-- Calendar Week Strip -->
      @if (activeTab() === 'calendar') {
        <div class="mb-6">
          <!-- Week Navigation -->
          <div class="flex items-center justify-between mb-3">
            <button (click)="prevWeek()" class="p-2 rounded-xl hover:bg-slate-100 transition-colors text-slate-500">
              <mat-icon class="text-[20px] h-[20px] w-[20px]">chevron_left</mat-icon>
            </button>
            <div class="text-center">
              <h3 class="text-sm font-bold text-slate-900">{{ weekLabel() }}</h3>
              @if (weekOffset() !== 0) {
                <button (click)="weekOffset.set(0); selectedCalDate.set(todayISO)" class="text-xs text-emerald-600 hover:text-emerald-700 font-medium">Back to Today</button>
              }
            </div>
            <button (click)="nextWeek()" class="p-2 rounded-xl hover:bg-slate-100 transition-colors text-slate-500">
              <mat-icon class="text-[20px] h-[20px] w-[20px]">chevron_right</mat-icon>
            </button>
          </div>

          <!-- Day Tiles -->
          <div class="grid grid-cols-7 gap-1.5">
            @for (day of weekDays(); track day.iso) {
              <button (click)="selectedCalDate.set(selectedCalDate() === day.iso ? '' : day.iso)"
                class="flex flex-col items-center py-2.5 rounded-xl transition-all duration-200 relative"
                [class]="selectedCalDate() === day.iso
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                  : day.isToday
                    ? 'bg-emerald-50 text-emerald-700 ring-2 ring-emerald-400'
                    : 'bg-white text-slate-700 hover:bg-slate-50 ring-1 ring-slate-200'">
                <span class="text-[10px] font-bold uppercase tracking-wide"
                  [class]="selectedCalDate() === day.iso ? 'text-emerald-100' : day.isToday ? 'text-emerald-500' : 'text-slate-400'">{{ day.dayName }}</span>
                <span class="text-lg font-bold leading-tight">{{ day.dayNum }}</span>
                <!-- Task dots -->
                @if (getTaskCountForDate(day.iso) > 0) {
                  <div class="flex gap-0.5 mt-1">
                    @for (dot of getDotsForDate(day.iso); track $index) {
                      <span class="w-1.5 h-1.5 rounded-full"
                        [class]="selectedCalDate() === day.iso ? 'bg-white/70' : dot === 'scheduled' ? 'bg-indigo-400' : 'bg-emerald-400'"></span>
                    }
                  </div>
                }
              </button>
            }
          </div>
        </div>

        <!-- Calendar Task List -->
        <div class="space-y-4">
          @if (calendarFilteredFavors().length === 0) {
            <div class="text-center py-12 px-8 bg-gradient-to-b from-indigo-50 to-white rounded-2xl border border-indigo-100">
              <div class="text-5xl mb-4">📅</div>
              <h3 class="text-xl font-bold text-slate-900 mb-2">
                {{ selectedCalDate() ? 'Nothing scheduled' : 'Your upcoming schedule' }}
              </h3>
              <p class="text-slate-500 text-sm mb-5">
                {{ selectedCalDate() ? 'No tasks on this day. Looks like a free day!' : 'Schedule tasks from the Post page to see them here.' }}
              </p>
              <a routerLink="/request"
                class="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 transition-all">
                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">event</mat-icon>
                Schedule a Task
              </a>
            </div>
          } @else {
            @for (group of calendarGroupedFavors(); track group.date) {
              <div>
                <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <mat-icon class="text-[16px] h-[16px] w-[16px]">event</mat-icon>
                  {{ formatGroupDate(group.date) }}
                  <span class="text-xs font-normal text-slate-400">({{ group.favors.length }} task{{ group.favors.length > 1 ? 's' : '' }})</span>
                </h3>
                @for (favor of group.favors; track favor.id) {
                  <a [routerLink]="['/favor', favor.id]"
                    class="block bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-2 hover:shadow-md transition-all">
                    <div class="flex items-center gap-3">
                      <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                        [class]="favor.status === 'Scheduled' ? 'bg-indigo-100' : 'bg-emerald-100'">
                        {{ getCategoryEmoji(favor.category) }}
                      </div>
                      <div class="flex-1 min-w-0">
                        <h4 class="font-semibold text-slate-900 truncate">{{ favor.title }}</h4>
                        <div class="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                          <span>📍 {{ favor.location }}</span>
                          @if ($any(favor).recurring) {
                            <span class="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">🔄 Recurring</span>
                          }
                        </div>
                      </div>
                      <div class="text-right flex-shrink-0">
                        <span class="text-lg font-bold text-slate-900">{{ '$' + favor.pay }}</span>
                        <span class="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset block mt-1"
                          [ngClass]="getStatusColor(favor.status)">
                          {{ favor.status }}
                        </span>
                      </div>
                    </div>
                  </a>
                }
              </div>
            }
          }
        </div>
      }

      <!-- Confirmation Dialog -->
      @if (confirmAction()) {
        <div class="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" (click)="confirmAction.set(null)">
          <div class="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full" (click)="$event.stopPropagation()">
            <div class="text-center">
              <div class="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center"
                [ngClass]="confirmAction()!.type === 'cancel' ? 'bg-red-100' : 'bg-amber-100'">
                <mat-icon [ngClass]="confirmAction()!.type === 'cancel' ? 'text-red-600' : 'text-amber-600'">
                  {{ confirmAction()!.type === 'cancel' ? 'cancel' : 'undo' }}
                </mat-icon>
              </div>
              <h3 class="text-lg font-semibold text-slate-900 mb-2">
                {{ confirmAction()!.type === 'cancel' ? 'Cancel this task?' : 'Unclaim this task?' }}
              </h3>
              <p class="text-sm text-slate-500 mb-6">
                {{ confirmAction()!.type === 'cancel'
                  ? 'This will permanently remove the task. This cannot be undone.'
                  : 'The task will be released back to the public pool for others to claim.' }}
              </p>
              <div class="flex gap-3">
                <button (click)="confirmAction.set(null)"
                  class="flex-1 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 transition-colors">
                  Keep it
                </button>
                <button (click)="executeConfirmedAction()"
                  [ngClass]="confirmAction()!.type === 'cancel'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'"
                  class="flex-1 rounded-xl px-4 py-2.5 text-sm font-medium shadow-sm transition-colors">
                  {{ confirmAction()!.type === 'cancel' ? 'Yes, Cancel' : 'Yes, Unclaim' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Payment Confirmation Dialog -->
      @if (paymentConfirm()) {
        <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" (click)="paymentConfirm.set(null)">
          <div class="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full transform transition-all" (click)="$event.stopPropagation()">
            <div class="text-center">
              <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 mx-auto mb-5 flex items-center justify-center">
                <mat-icon class="text-emerald-600 text-3xl">payments</mat-icon>
              </div>
              <h3 class="text-xl font-black text-slate-900 mb-1">Confirm Payment</h3>
              <p class="text-sm text-slate-500 mb-6">You're paying for this task:</p>
              
              <div class="bg-slate-50 rounded-2xl p-4 mb-6 text-left border border-slate-100">
                <h4 class="font-bold text-slate-900 mb-1">{{ paymentConfirm()!.title }}</h4>
                <div class="flex items-center justify-between">
                  <span class="text-xs text-slate-500">{{ paymentConfirm()!.category }}</span>
                  <span class="text-2xl font-black text-emerald-600">{{ '$' + paymentConfirm()!.pay }}</span>
                </div>
              </div>

              <div class="flex gap-3">
                <button (click)="paymentConfirm.set(null)"
                  class="flex-1 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                <button (click)="executePayment()"
                  [disabled]="payingFavorId()"
                  class="flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 shadow-lg shadow-emerald-200 hover:from-emerald-700 hover:to-teal-700 transition-all disabled:opacity-60">
                  @if (payingFavorId()) {
                    <mat-icon class="animate-spin text-[18px] h-[18px] w-[18px]">refresh</mat-icon>
                  } @else {
                    Confirm & Pay
                  }
                </button>
              </div>
              <p class="text-[10px] text-slate-400 mt-4">🛡️ Secure payment via Stripe</p>
            </div>
          </div>
        </div>
      }

      <!-- Shoutout Review Popup -->
      @if (shoutoutFavor()) {
        <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-sm w-full" (click)="$event.stopPropagation()">
            <div class="text-center">
              <div class="text-4xl mb-3">🌟</div>
              <h3 class="text-xl font-black text-slate-900 mb-1">
                @if (shoutoutFavor()!.askerId === auth.user()?.uid) {
                  How did {{ $any(shoutoutFavor()).doerName || 'your helper' }} do?
                } @else {
                  Give {{ shoutoutFavor()!.askerName || 'the poster' }} a shoutout!
                }
              </h3>
              <p class="text-xs text-slate-400 mb-5">Your rating helps the community grow 💚</p>

              <!-- Stars -->
              <div class="flex justify-center gap-1 mb-2">
                @for (star of [1,2,3,4,5]; track star) {
                  <button (click)="shoutoutScore.set(star)"
                    class="text-3xl transition-transform hover:scale-125 active:scale-95 cursor-pointer"
                    [class.text-amber-400]="star <= shoutoutScore()"
                    [class.text-slate-300]="star > shoutoutScore()">
                    ★
                  </button>
                }
              </div>
              @if (shoutoutScore() > 0) {
                <p class="text-sm font-medium text-slate-500 mb-4">
                  {{ shoutoutScore() === 5 ? 'Outstanding! 🔥' : shoutoutScore() === 4 ? 'Great!' : shoutoutScore() === 3 ? 'Good' : shoutoutScore() === 2 ? 'Fair' : 'Needs work' }}
                </p>
              }

              <!-- Review Text -->
              <textarea [(ngModel)]="shoutoutText" rows="2"
                placeholder="Say something nice! (optional)"
                class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none mb-4"></textarea>

              <!-- Trust Tags -->
              <div class="mb-5">
                <p class="text-xs font-medium text-slate-500 mb-2 text-left">Award trust tags</p>
                <div class="flex flex-wrap gap-1.5">
                  @for (tag of trustTags; track tag.key) {
                    <button type="button" (click)="toggleShoutoutTag(tag.key)"
                      class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all"
                      [class]="shoutoutTags().includes(tag.key) ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300 shadow-sm' : 'bg-slate-50 text-slate-500 ring-1 ring-slate-200 hover:bg-slate-100'">
                      <span>{{ tag.emoji }}</span>
                      <span>{{ tag.label }}</span>
                    </button>
                  }
                </div>
              </div>

              <!-- Actions -->
              <div class="flex gap-3">
                <button (click)="skipShoutout()"
                  class="flex-1 rounded-xl px-4 py-3 text-sm font-bold text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 transition-colors">
                  Skip
                </button>
                <button (click)="submitShoutout()"
                  [disabled]="shoutoutScore() === 0 || submittingShoutout()"
                  class="flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white bg-emerald-600 shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all disabled:opacity-50">
                  @if (submittingShoutout()) {
                    <mat-icon class="animate-spin text-[18px] h-[18px] w-[18px]">refresh</mat-icon>
                  } @else {
                    <mat-icon class="mr-1.5 text-[16px] h-[16px] w-[16px]">favorite</mat-icon>
                    Send Shoutout
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      @if (activeTab() !== 'calendar') {
      <div class="space-y-4">
        @if (loading()) {
          <div class="flex justify-center p-12">
            <mat-icon class="animate-spin text-slate-400">refresh</mat-icon>
          </div>
        } @else {
          @let items = activeTab() === 'active' ? activeFavors() : completedFavors();
          @if (items.length === 0) {
            <div class="text-center py-12 px-8 bg-gradient-to-b from-slate-50 to-white rounded-2xl border border-slate-200">
              @if (activeTab() === 'active') {
                <div class="text-5xl mb-4">📭</div>
                <h3 class="text-xl font-bold text-slate-900 mb-2">No active tasks</h3>
                <p class="text-slate-500 text-sm mb-6 max-w-sm mx-auto">
                  @if (completedFavors().length > 0) {
                    You've helped {{ completedFavors().length }} neighbor{{ completedFavors().length > 1 ? 's' : '' }} so far! Ready for your next gig?
                  } @else {
                    Whether you need help or want to earn — start here.
                  }
                </p>
                <div class="flex flex-col sm:flex-row gap-3 justify-center">
                  <a routerLink="/"
                    class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-all">
                    <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">explore</mat-icon>
                    Help a Neighbor
                  </a>
                  <a routerLink="/request"
                    class="inline-flex items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 transition-all">
                    <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">add</mat-icon>
                    Post a Task
                  </a>
                </div>
              } @else {
                <div class="text-5xl mb-4">🏆</div>
                <h3 class="text-xl font-bold text-slate-900 mb-2">No completed tasks yet</h3>
                <p class="text-slate-500 text-sm mb-6 max-w-sm mx-auto">
                  Complete some gigs to build your reputation and earn your verified badge!
                </p>
                <a routerLink="/"
                  class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-all">
                  <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">explore</mat-icon>
                  Find Your First Gig
                </a>
              }
            </div>
          } @else {
            @for (favor of items; track favor.id) {
              <a [routerLink]="['/favor', favor.id]" class="block bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                <div class="p-5 sm:p-6">
                  <div class="flex justify-between items-start mb-4">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset"
                          [ngClass]="getStatusColor(favor.status)">
                          <mat-icon class="text-[14px] h-[14px] w-[14px] mr-1">{{ getStatusIcon(favor.status) }}</mat-icon>
                          {{ favor.status }}
                        </span>
                        <span class="inline-flex items-center rounded-md bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/10">
                          {{ favor.category }}
                        </span>
                        @if (favor.askerId === auth.user()?.uid) {
                          <span class="inline-flex items-center rounded-md bg-violet-50 px-2 py-1 text-xs font-medium text-violet-600 ring-1 ring-inset ring-violet-500/10">
                            You Posted
                          </span>
                        }
                      </div>
                      <h3 class="text-xl font-semibold text-slate-900">{{ favor.title }}</h3>
                    </div>
                    <span class="text-2xl font-bold text-slate-900">\${{ favor.pay }}</span>
                  </div>
                  
                  <p class="text-slate-600 mb-4 line-clamp-2">{{ favor.description }}</p>

                  <div class="flex items-center gap-4 text-sm text-slate-500 mb-4">
                    <div class="flex items-center gap-1">
                      <mat-icon class="text-[18px] h-[18px] w-[18px]">location_on</mat-icon>
                      {{ favor.location }}
                    </div>
                    <div class="flex items-center gap-1">
                      <mat-icon class="text-[18px] h-[18px] w-[18px]">schedule</mat-icon>
                      {{ favor.createdAt | timeAgo }}
                    </div>
                  </div>

                  <!-- Rating UI for Paid favors (asker can rate) -->
                  @if (favor.status === 'Paid' && favor.askerId === auth.user()?.uid && !favor.doerRating) {
                    <div class="bg-amber-50 rounded-xl p-4 mb-4 border border-amber-100" (click)="$event.preventDefault(); $event.stopPropagation()">
                      <p class="text-sm font-medium text-amber-800 mb-2">Rate your Doer</p>
                      <div class="flex gap-1">
                        @for (star of [1,2,3,4,5]; track star) {
                          <button (click)="rateFavor(favor.id, star)"
                            (mouseenter)="hoverRating.set(star)"
                            (mouseleave)="hoverRating.set(0)"
                            class="p-1 transition-transform hover:scale-110">
                            <mat-icon [class]="(hoverRating() || 0) >= star ? 'text-amber-400' : 'text-slate-300'" 
                              class="text-[28px] h-[28px] w-[28px]">star</mat-icon>
                          </button>
                        }
                      </div>
                    </div>
                  }
                  @if (favor.doerRating) {
                    <div class="flex items-center gap-1 mb-4">
                      @for (star of [1,2,3,4,5]; track star) {
                        <mat-icon [class]="favor.doerRating! >= star ? 'text-amber-400' : 'text-slate-200'" 
                          class="text-[20px] h-[20px] w-[20px]">star</mat-icon>
                      }
                      <span class="ml-1 text-sm text-slate-500">Rated</span>
                    </div>
                  }

                  <div class="pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                    @for (transition of favor.allowedTransitions; track transition) {
                      @if (transition !== 'Cancelled') {
                        @if (transition === 'Open') {
                          <button (click)="requestUnclaim($event, favor.id)"
                            class="inline-flex items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50 transition-colors">
                            <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">undo</mat-icon>
                            Unclaim
                          </button>
                        } @else if (transition === 'Paid') {
                          @if (favor.askerId === auth.user()?.uid) {
                            <button (click)="requestPayment($event, favor)"
                              [disabled]="payingFavorId() === favor.id"
                              class="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:from-emerald-700 hover:to-teal-700 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none">
                              @if (payingFavorId() === favor.id) {
                                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px] animate-spin">refresh</mat-icon>
                                Processing...
                              } @else {
                                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">payments</mat-icon>
                                Pay {{ '$' + favor.pay }} Now
                              }
                            </button>
                          } @else {
                            <button (click)="advanceStatus($event, favor.id, transition)"
                              class="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors">
                              <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">{{ getStatusIcon(transition) }}</mat-icon>
                              Mark as {{ transition }}
                            </button>
                          }
                        } @else {
                          <button (click)="advanceStatus($event, favor.id, transition)"
                            class="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors">
                            <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">{{ getStatusIcon(transition) }}</mat-icon>
                            Mark as {{ transition }}
                          </button>
                        }
                      }
                    }
                    @if (favor.askerId === auth.user()?.uid && favor.allowedTransitions?.includes('Cancelled')) {
                      <button (click)="requestCancel($event, favor.id)"
                        class="inline-flex items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-medium text-red-600 shadow-sm ring-1 ring-red-200 hover:bg-red-50 transition-colors">
                        <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">cancel</mat-icon>
                        Cancel
                      </button>
                    }
                  </div>
                </div>
              </a>
            }
          }
        }
      </div>
      }
    </div>
  `
})
export class MyFavorsComponent implements OnInit {
  private api = inject(ApiService);
  private platformId = inject(PLATFORM_ID);
  private snackBar = inject(MatSnackBar);
  private payment = inject(PaymentService);
  auth = inject(AuthService);

  allFavors = signal<Favor[]>([]);
  loading = signal(true);
  activeTab = signal<'active' | 'completed' | 'calendar'>('active');
  hoverRating = signal(0);
  confirmAction = signal<{ type: 'cancel' | 'unclaim'; favorId: string } | null>(null);
  paymentConfirm = signal<Favor | null>(null);
  payingFavorId = signal<string | null>(null);
  paymentSuccess = signal<Favor | null>(null);
  // Shoutout popup state
  shoutoutFavor = signal<Favor | null>(null);
  shoutoutScore = signal(0);
  shoutoutText = '';
  shoutoutTags = signal<string[]>([]);
  submittingShoutout = signal(false);
  trustTags = TRUST_TAGS;

  activeFavors = signal<Favor[]>([]);
  completedFavors = signal<Favor[]>([]);
  scheduledFavors = signal<Favor[]>([]);

  // --- Calendar ---
  weekOffset = signal(0);
  selectedCalDate = signal('');
  todayISO = new Date().toISOString().split('T')[0];

  private static DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  private static MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  weekDays = computed(() => {
    const offset = this.weekOffset();
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + (offset * 7)); // Sunday
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      return {
        iso,
        dayName: MyFavorsComponent.DAY_NAMES[d.getDay()],
        dayNum: d.getDate(),
        isToday: iso === this.todayISO,
      };
    });
  });

  weekLabel = computed(() => {
    const days = this.weekDays();
    if (days.length === 0) return '';
    const first = new Date(days[0].iso + 'T12:00:00');
    const last = new Date(days[6].iso + 'T12:00:00');
    const fm = MyFavorsComponent.MONTH_NAMES[first.getMonth()];
    const lm = MyFavorsComponent.MONTH_NAMES[last.getMonth()];
    return fm === lm
      ? `${fm} ${first.getDate()} – ${last.getDate()}`
      : `${fm} ${first.getDate()} – ${lm} ${last.getDate()}`;
  });

  calendarFilteredFavors = computed(() => {
    const scheduled = this.scheduledFavors();
    const active = this.activeFavors();
    const all = [...scheduled, ...active.filter(f => (f as any).scheduledDate)];
    const selectedDate = this.selectedCalDate();
    if (selectedDate) {
      return all.filter(f => (f as any).scheduledDate === selectedDate);
    }
    return all;
  });

  calendarGroupedFavors = computed(() => {
    const favors = this.calendarFilteredFavors();
    const groups: { date: string; favors: Favor[] }[] = [];
    const map = new Map<string, Favor[]>();
    for (const f of favors) {
      const date = (f as any).scheduledDate || 'unscheduled';
      if (!map.has(date)) map.set(date, []);
      map.get(date)!.push(f);
    }
    for (const [date, items] of map) {
      groups.push({ date, favors: items });
    }
    groups.sort((a, b) => a.date.localeCompare(b.date));
    return groups;
  });

  constructor() {
    effect(() => {
      const _user = this.auth.user();
      if (isPlatformBrowser(this.platformId) && _user) {
        this.loadMyFavors();
      }
    });
  }

  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) {
      this.loading.set(false);
    }
  }

  loadMyFavors() {
    this.loading.set(true);
    this.api.getMyFavors(this.auth.user()?.uid || '').subscribe({
      next: (data) => {
        const uid = this.auth.user()?.uid || '';
        this.allFavors.set(data);
        // Active: include tasks you're doing (doer) or tasks you posted that are in-progress (not Open)
        this.activeFavors.set(data.filter(f => {
          const isActive = ['Open', 'Scheduled', 'Claimed', 'Check-in'].includes(f.status);
          if (!isActive) return false;
          // If it's Open and you're only the asker (not the doer), skip it — it's on the dashboard
          if (f.status === 'Open' && f.askerId === uid && f.doerId !== uid) return false;
          return true;
        }));
        this.completedFavors.set(data.filter(f => ['Completed', 'Paid', 'Cancelled'].includes(f.status)));
        this.scheduledFavors.set(data.filter(f => f.status === 'Scheduled' || (f as any).scheduledDate));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  advanceStatus(event: Event, favorId: string, nextStatus: string) {
    event.preventDefault();
    event.stopPropagation();
    this.api.updateFavorStatus(favorId, nextStatus, this.auth.user()?.uid || '').subscribe({
      next: () => {
        this.snackBar.open(`Status updated to ${nextStatus}!`, 'OK', { duration: 3000 });
        this.loadMyFavors();
        // Auto-trigger shoutout when doer marks task as Completed
        if (nextStatus === 'Completed') {
          const favor = this.allFavors().find(f => f.id === favorId);
          if (favor) {
            this.openShoutout(favor);
          }
        }
      }
    });
  }

  requestUnclaim(event: Event, favorId: string) {
    event.preventDefault();
    event.stopPropagation();
    this.confirmAction.set({ type: 'unclaim', favorId });
  }

  requestCancel(event: Event, favorId: string) {
    event.preventDefault();
    event.stopPropagation();
    this.confirmAction.set({ type: 'cancel', favorId });
  }

  executeConfirmedAction() {
    const action = this.confirmAction();
    if (!action) return;
    this.confirmAction.set(null);

    if (action.type === 'unclaim') {
      this.api.updateFavorStatus(action.favorId, 'Open', this.auth.user()?.uid || '').subscribe({
        next: () => {
          this.snackBar.open('Task released back to the pool.', 'OK', { duration: 3000 });
          this.loadMyFavors();
        }
      });
    } else {
      this.api.cancelFavor(action.favorId, this.auth.user()?.uid || '').subscribe({
        next: () => {
          this.snackBar.open('Task cancelled.', 'OK', { duration: 3000 });
          this.loadMyFavors();
        }
      });
    }
  }

  rateFavor(favorId: string, score: number) {
    this.api.rateFavor(favorId, this.auth.user()?.uid || '', score).subscribe({
      next: () => {
        this.snackBar.open(`Rated ${score} star${score > 1 ? 's' : ''}! ⭐`, 'OK', { duration: 3000 });
        this.loadMyFavors();
      }
    });
  }

  getStatusColor(status: string): string {
    return STATUS_COLORS[status] ?? 'bg-slate-50 text-slate-700 ring-slate-500/10';
  }

  getStatusIcon(status: string): string {
    return STATUS_ICONS[status] ?? 'info';
  }

  requestPayment(event: Event, favor: Favor) {
    event.preventDefault();
    event.stopPropagation();
    this.paymentConfirm.set(favor);
  }

  executePayment() {
    const favor = this.paymentConfirm();
    if (!favor) return;
    this.payingFavorId.set(favor.id);

    this.payment.createCheckoutSession(favor.id, favor.pay, favor.title, this.auth.user()?.uid || '').subscribe({
      next: (data) => {
        this.paymentConfirm.set(null);
        if (data.url) {
          this.payment.redirectToCheckout(data.url);
        } else {
          this.payingFavorId.set(null);
          this.snackBar.open('Could not create Stripe session.', 'OK', { duration: 3000 });
        }
      },
      error: (err) => {
        const msg = err?.error?.error || 'Payment failed.';
        // If Stripe not configured, fall back to manual advance
        if (msg.includes('not configured')) {
          this.api.updateFavorStatus(favor.id, 'Paid', this.auth.user()?.uid || '').subscribe({
            next: () => {
              this.paymentConfirm.set(null);
              this.payingFavorId.set(null);
              this.paymentSuccess.set(favor);
              this.loadMyFavors();
              // Auto-open shoutout after short celebration
              setTimeout(() => this.openShoutout(favor), 600);
            },
            error: () => {
              this.payingFavorId.set(null);
              this.paymentConfirm.set(null);
              this.snackBar.open('Could not update status.', 'OK', { duration: 3000 });
            }
          });
        } else {
          this.payingFavorId.set(null);
          this.paymentConfirm.set(null);
          this.snackBar.open(msg, 'OK', { duration: 4000 });
        }
      }
    });
  }

  dismissPaymentSuccess() {
    this.paymentSuccess.set(null);
  }

  // --- Shoutout popup methods ---
  openShoutout(favor: Favor) {
    this.paymentSuccess.set(null);
    this.shoutoutScore.set(0);
    this.shoutoutText = '';
    this.shoutoutTags.set([]);
    this.shoutoutFavor.set(favor);
  }

  toggleShoutoutTag(key: string) {
    const current = this.shoutoutTags();
    if (current.includes(key)) {
      this.shoutoutTags.set(current.filter(k => k !== key));
    } else {
      this.shoutoutTags.set([...current, key]);
    }
  }

  skipShoutout() {
    this.shoutoutFavor.set(null);
    this.snackBar.open('No worries — you can always leave a shoutout later.', 'OK', { duration: 3000 });
  }

  submitShoutout() {
    const favor = this.shoutoutFavor();
    const uid = this.auth.user()?.uid;
    if (!favor || !uid || this.shoutoutScore() === 0) return;
    this.submittingShoutout.set(true);
    fetch(`/api/favors/${favor.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        score: this.shoutoutScore(),
        review: this.shoutoutText,
        fromUserId: uid,
        trustTags: this.shoutoutTags(),
      }),
    }).then(r => r.json()).then(() => {
      this.submittingShoutout.set(false);
      this.shoutoutFavor.set(null);
      this.snackBar.open('Shoutout sent! 💚 Thanks for helping the community.', 'OK', { duration: 4000 });
      this.loadMyFavors();
    }).catch(() => {
      this.submittingShoutout.set(false);
      this.snackBar.open('Failed to submit review.', 'OK', { duration: 3000 });
    });
  }

  // --- Calendar helpers ---
  prevWeek() { this.weekOffset.update(v => v - 1); }
  nextWeek() { this.weekOffset.update(v => v + 1); }

  getTaskCountForDate(iso: string): number {
    return this.allFavors().filter(f => (f as any).scheduledDate === iso).length;
  }

  getDotsForDate(iso: string): string[] {
    return this.allFavors()
      .filter(f => (f as any).scheduledDate === iso)
      .slice(0, 3)
      .map(f => f.status === 'Scheduled' ? 'scheduled' : 'active');
  }

  formatGroupDate(iso: string): string {
    if (iso === 'unscheduled') return 'Unscheduled';
    const d = new Date(iso + 'T12:00:00');
    const today = new Date();
    if (iso === this.todayISO) return 'Today';
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    if (iso === tomorrow.toISOString().split('T')[0]) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  }

  getCategoryEmoji(category: string): string {
    return CATEGORIES.find(c => c.name === category)?.emoji || '✨';
  }
}
