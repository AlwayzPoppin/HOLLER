import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';

import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { PaymentService } from '../../services/payment.service';
import { Favor } from '../../models/favor.model';
import { TimeAgoPipe } from '../../pipes/time-ago.pipe';
import { FavorChatComponent } from '../favor-chat/favor-chat';
import { TRUST_TAGS } from '../../constants/trust';
import { CATEGORIES } from '../../constants/categories';

const ALL_STEPS = ['Created', 'Open', 'Claimed', 'Check-in', 'Completed', 'Paid'];
const BOOKING_STEPS = ['Requested', 'Confirmed', 'Check-in', 'Completed', 'Paid'];

const STATUS_COLORS: Record<string, string> = {
  'Created': 'bg-slate-100 text-slate-600 border-slate-300',
  'Open': 'bg-green-50 text-green-700 border-green-400',
  'Requested': 'bg-amber-50 text-amber-700 border-amber-400',
  'Confirmed': 'bg-blue-50 text-blue-700 border-blue-400',
  'Claimed': 'bg-blue-50 text-blue-700 border-blue-400',
  'Check-in': 'bg-orange-50 text-orange-700 border-orange-400',
  'Completed': 'bg-emerald-50 text-emerald-700 border-emerald-400',
  'Paid': 'bg-purple-50 text-purple-700 border-purple-400',
  'Cancelled': 'bg-red-50 text-red-700 border-red-400',
};

const STATUS_ICONS: Record<string, string> = {
  'Created': 'note_add',
  'Open': 'public',
  'Requested': 'send',
  'Confirmed': 'verified',
  'Claimed': 'handshake',
  'Check-in': 'pin_drop',
  'Completed': 'check_circle',
  'Paid': 'payments',
  'Cancelled': 'cancel',
};

@Component({
  selector: 'app-favor-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatSnackBarModule, FormsModule, TimeAgoPipe, FavorChatComponent],
  template: `
    <div class="max-w-3xl mx-auto p-4 sm:p-6">
      @if (loading()) {
        <div class="flex justify-center p-12">
          <mat-icon class="animate-spin text-slate-400">refresh</mat-icon>
        </div>
      } @else if (favor(); as f) {
        <!-- Back + Title -->
        <div class="mb-6 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <a routerLink="/" class="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-500">
              <mat-icon>arrow_back</mat-icon>
            </a>
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
              <span class="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset"
                [ngClass]="getStatusColor(f.status)">
                <mat-icon class="text-[14px] h-[14px] w-[14px] mr-1">{{ getStatusIcon(f.status) }}</mat-icon>
                {{ f.status }}
              </span>
              <span class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                {{ f.category }}
              </span>
              @if (f.notifyFavoritesFirst) {
                <span class="inline-flex items-center rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                  <mat-icon class="text-[14px] h-[14px] w-[14px] mr-1">star</mat-icon>
                  Exclusive
                </span>
              }
            </div>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">{{ f.title }}</h1>
          </div>
        </div>
        <div class="text-right flex flex-col items-end gap-2">
          <span class="text-3xl font-bold text-slate-900">\${{ f.pay }}</span>
          <div class="flex gap-2">
            @if (['Claimed', 'Check-in', 'Completed'].includes(f.status)) {
              <button (click)="showSosModal.set(true)" 
                class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 ring-1 ring-red-200 transition-all">
                <mat-icon class="text-[14px] h-[14px] w-[14px]">verified_user</mat-icon>
                Safety
              </button>
            }
            <button (click)="shareTask(f)" class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-slate-700 transition-all">
              <mat-icon class="text-[14px] h-[14px] w-[14px]">share</mat-icon>
              Share
            </button>
            <button (click)="flagTask(f)" class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200 hover:bg-red-50 hover:text-red-700 hover:ring-red-200 transition-all" title="Report this task">
              <mat-icon class="text-[14px] h-[14px] w-[14px]">flag</mat-icon>
              Flag
            </button>
          </div>
        </div>
      </div>

        <!-- Horizontal Status Stepper -->
        @if (f.status !== 'Cancelled') {
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 mb-6">
            <div class="flex items-center justify-between">
              @for (step of activeSteps; track step; let i = $index; let last = $last) {
                <div class="flex items-center gap-1.5"
                  [class.opacity-40]="getStepIndex(f.status) < i">
                  <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold"
                    [ngClass]="getStepIndex(f.status) >= i
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500'">
                    @if (getStepIndex(f.status) > i) {
                      <mat-icon class="text-[14px] h-[14px] w-[14px]">check</mat-icon>
                    } @else {
                      {{ i + 1 }}
                    }
                  </div>
                  <span class="text-xs font-medium hidden sm:inline"
                    [class.text-emerald-700]="getStepIndex(f.status) >= i"
                    [class.text-slate-400]="getStepIndex(f.status) < i">
                    {{ step }}
                  </span>
                </div>
                @if (!last) {
                  <div class="flex-1 h-0.5 mx-1"
                    [ngClass]="getStepIndex(f.status) > i ? 'bg-emerald-400' : 'bg-slate-200'"></div>
                }
              }
            </div>
          </div>
        } @else {
          <div class="bg-red-50 rounded-2xl border border-red-200 p-4 mb-6 text-center">
            <mat-icon class="text-red-500 text-3xl h-8 w-8 mb-1">cancel</mat-icon>
            <p class="text-sm font-medium text-red-700">This task has been cancelled.</p>
          </div>
        }

        <!-- Photo Gallery -->
        @if (f.images && f.images.length > 0) {
          <div class="mb-6">
            <!-- Before/After Toggle (for tasks with both) -->
            @if (hasBefore(f) && hasAfter(f)) {
              <div class="flex gap-1 bg-slate-100 p-1 rounded-lg mb-3 w-fit">
                <button (click)="galleryFilter.set('all')"
                  [class]="galleryFilter() === 'all' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'"
                  class="px-3 py-1 rounded-md text-xs font-semibold transition-all">All</button>
                <button (click)="galleryFilter.set('before')"
                  [class]="galleryFilter() === 'before' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'"
                  class="px-3 py-1 rounded-md text-xs font-semibold transition-all">📸 Before</button>
                <button (click)="galleryFilter.set('after')"
                  [class]="galleryFilter() === 'after' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'"
                  class="px-3 py-1 rounded-md text-xs font-semibold transition-all">✅ After</button>
              </div>
            }
            <div class="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
              @for (img of getFilteredImages(f); track $index) {
                <div class="relative flex-shrink-0 w-28 h-28 rounded-xl overflow-hidden border border-slate-200 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                  (click)="lightboxImage.set(img.url)">
                  <img [src]="img.url" alt="Task photo" class="w-full h-full object-cover">
                  @if (img.role !== 'general') {
                    <span class="absolute bottom-1 left-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md"
                      [class]="img.role === 'after' ? 'bg-emerald-500 text-white' : 'bg-indigo-500 text-white'">
                      {{ img.role === 'after' ? 'AFTER' : 'BEFORE' }}
                    </span>
                  }
                </div>
              }
            </div>
          </div>
        }

        <!-- Upload After Photos (for helper, once task is completed/paid) -->
        @if (f.doerId === auth.user()?.uid && ['Completed', 'Paid'].includes(f.status) && !hasAfter(f)) {
          <div class="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 mb-6">
            <input type="file" accept="image/*" multiple (change)="onAfterPhotoSelected($event, f.id)" class="hidden" #afterInput>
            <button (click)="afterInput.click()" class="w-full flex items-center justify-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition-colors">
              <mat-icon class="text-[18px] h-[18px] w-[18px]">add_a_photo</mat-icon>
              Add Completion Photos
            </button>
            <p class="text-xs text-emerald-500 text-center mt-1">Show the homeowner your finished work</p>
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

        <!-- Info Cards -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mb-6">
          <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Details</h2>
          <p class="text-slate-700 leading-relaxed mb-6">{{ f.description }}</p>

          @if (getExpectations(f.category).length > 0) {
            <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
              <h4 class="text-xs font-bold text-blue-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <mat-icon class="text-[16px] h-[16px] w-[16px]">info</mat-icon>
                What to Expect
              </h4>
              <ul class="space-y-1.5">
                @for (exp of getExpectations(f.category); track exp) {
                  <li class="flex items-start gap-2 text-sm text-blue-700">
                    <span class="mt-0.5 text-[10px]">✅</span>
                    <span>{{ exp }}</span>
                  </li>
                }
              </ul>
            </div>
          }
          
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div class="flex items-center gap-2 text-slate-600">
              <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-400">location_on</mat-icon>
              <span>{{ f.location }}</span>
            </div>
            <div class="flex items-center gap-2 text-slate-600">
              <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-400">schedule</mat-icon>
              <span>{{ f.createdAt | timeAgo }}</span>
            </div>
            <div class="flex items-center gap-2 text-slate-600">
              <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-400">person</mat-icon>
              <span>Posted by: {{ f.askerId }}</span>
            </div>
            @if (f.doerId) {
              <div class="flex items-center gap-2 text-slate-600">
                <mat-icon class="text-[18px] h-[18px] w-[18px] text-slate-400">engineering</mat-icon>
                <span>Claimed by: {{ f.doerId }}</span>
              </div>
            }
          </div>
        </div>

        <!-- Role-Based Action Zones -->
        @if (f.status !== 'Cancelled' && f.status !== 'Paid') {
          <div class="mb-6">

            <!-- === POSTER VIEW === -->
            @if (f.askerId === auth.user()?.uid) {
              <div class="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-200 p-4 sm:p-5">
                <div class="flex items-center gap-2 mb-3">
                  <mat-icon class="text-[18px] h-[18px] w-[18px] text-indigo-500">admin_panel_settings</mat-icon>
                  <span class="text-xs font-bold text-indigo-600 uppercase tracking-wider">Your Listing</span>
                </div>
                <div class="flex flex-wrap gap-2">
                  @if (f.allowedTransitions?.includes('Cancelled')) {
                    <button (click)="cancelFavor(f.id)"
                      class="inline-flex items-center justify-center rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-red-600 shadow-sm ring-1 ring-red-200 hover:bg-red-50 transition-colors">
                      <mat-icon class="mr-1.5 text-[16px] h-[16px] w-[16px]">cancel</mat-icon>
                      Cancel Task
                    </button>
                  }
                  @if (f.allowedTransitions?.includes('Paid')) {
                    <button (click)="requestPayment(f)"
                      [disabled]="payingFavorId()"
                      class="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:from-emerald-700 hover:to-teal-700 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none">
                      @if (payingFavorId()) {
                        <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px] animate-spin">refresh</mat-icon>
                        Processing...
                      } @else {
                        <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">payments</mat-icon>
                        Pay {{ '$' + f.pay }} Now
                      }
                    </button>
                  }
                  @if (f.status === 'Open' || f.status === 'Scheduled') {
                    <span class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
                      <mat-icon class="text-[14px] h-[14px] w-[14px]">hourglass_top</mat-icon>
                      Waiting for a helper to claim
                    </span>
                  }
                  @if (f.doerId && ['Claimed', 'Check-in'].includes(f.status)) {
                    <span class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                      <mat-icon class="text-[14px] h-[14px] w-[14px]">person</mat-icon>
                      Claimed by {{ f.doerName || 'a helper' }} · In progress
                    </span>
                  }
                  @if (f.status === 'Completed') {
                    <span class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-xs font-medium text-blue-700 ring-1 ring-blue-200">
                      <mat-icon class="text-[14px] h-[14px] w-[14px]">check_circle</mat-icon>
                      Work done — ready to pay!
                    </span>
                  }
                </div>
              </div>

            <!-- === ASSIGNED HELPER VIEW === -->
            } @else if (f.doerId === auth.user()?.uid) {
              <div class="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 p-4 sm:p-5">
                <div class="flex items-center gap-2 mb-3">
                  <mat-icon class="text-[18px] h-[18px] w-[18px] text-emerald-600">engineering</mat-icon>
                  <span class="text-xs font-bold text-emerald-700 uppercase tracking-wider">Assigned to You</span>
                </div>
                <div class="flex flex-wrap gap-2">
                  @if (f.allowedTransitions?.includes('Check-in')) {
                    <button (click)="advanceStatus(f.id, 'Check-in')"
                      class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 transition-colors">
                      <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">pin_drop</mat-icon>
                      I've Arrived
                    </button>
                  }
                  @if (f.allowedTransitions?.includes('Completed')) {
                    <button (click)="advanceStatus(f.id, 'Completed')"
                      class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 transition-colors">
                      <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">check_circle</mat-icon>
                      Mark Complete
                    </button>
                  }
                  @if (f.allowedTransitions?.includes('Open')) {
                    <button (click)="advanceStatus(f.id, 'Open')"
                      class="inline-flex items-center justify-center rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50 transition-colors">
                      <mat-icon class="mr-1.5 text-[16px] h-[16px] w-[16px]">undo</mat-icon>
                      Unclaim
                    </button>
                  }
                  @if (f.allowedTransitions?.includes('Confirmed')) {
                    <button (click)="advanceStatus(f.id, 'Confirmed')"
                      class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 transition-colors">
                      <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">verified</mat-icon>
                      Accept Booking
                    </button>
                  }
                </div>
              </div>

            <!-- === POTENTIAL HELPER VIEW === -->
            } @else {
              @if (f.status === 'Open' && f.allowedTransitions?.includes('Claimed')) {
                <button (click)="advanceStatus(f.id, 'Claimed')"
                  class="w-full inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all hover:scale-[1.02]">
                  <mat-icon class="mr-2 text-[20px] h-[20px] w-[20px]">handshake</mat-icon>
                  Claim This Task — {{ '$' + f.pay }}
                </button>
              } @else if (f.doerId) {
                <div class="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-center">
                  <mat-icon class="text-slate-300 text-3xl h-8 w-8 mb-1">person_off</mat-icon>
                  <p class="text-sm font-medium text-slate-500">This task has been claimed by another helper.</p>
                </div>
              }
            }

          </div>
        }

        <!-- Condensed Status History -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6">
          <h2 class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Activity Log</h2>
          <div class="divide-y divide-slate-100">
            @for (update of f.statusUpdates; track $index) {
              <div class="flex items-center gap-3 py-2.5">
                <div class="w-2 h-2 rounded-full flex-shrink-0"
                  [ngClass]="getTimelineDot(update.status)"></div>
                <span class="text-sm font-medium text-slate-800 min-w-16">{{ update.status }}</span>
                @if (update.note) {
                  <span class="text-sm text-slate-500 flex-1 truncate">{{ update.note }}</span>
                }
                <span class="text-xs text-slate-400 whitespace-nowrap">{{ update.timestamp | timeAgo }}</span>
              </div>
            }
          </div>
        </div>

        <!-- Review/Rating (for Completed or Paid favors) -->
        @if (['Completed', 'Paid'].includes(f.status) && !hasRated()) {
          <div class="rating-section bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 mt-6">
            <div class="flex items-center gap-2 mb-1">
              <span class="text-2xl">🌟</span>
              <h2 class="text-lg font-bold text-slate-900">
                @if (f.askerId === auth.user()?.uid) {
                  How did {{ f.doerName || 'your helper' }} do?
                } @else {
                  Give {{ f.askerName || 'the poster' }} a shoutout!
                }
              </h2>
            </div>
            <p class="text-sm text-slate-400 mb-4">Your rating helps the Fayetteville community grow 💚</p>
            <div class="flex gap-1 mb-4">
              @for (star of [1,2,3,4,5]; track star) {
                <button (click)="ratingScore.set(star)" 
                  class="text-3xl transition-transform hover:scale-125 active:scale-95"
                  [class.text-amber-400]="star <= ratingScore()"
                  [class.text-slate-300]="star > ratingScore()">
                  ★
                </button>
              }
              @if (ratingScore() > 0) {
                <span class="ml-2 text-sm font-medium text-slate-500 self-center">
                  {{ ratingScore() === 5 ? 'Outstanding! 🔥' : ratingScore() === 4 ? 'Great!' : ratingScore() === 3 ? 'Good' : ratingScore() === 2 ? 'Fair' : 'Poor' }}
                </span>
              }
            </div>
            <textarea [(ngModel)]="reviewText" rows="2"
              [placeholder]="f.askerId === auth.user()?.uid ? 'What made ' + (f.doerName || 'them') + ' great? (optional)' : 'Say something nice! (optional)'"
              class="w-full rounded-xl border-slate-300 px-4 py-2.5 text-sm border focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none mb-3"></textarea>
            <!-- Trust Tag Selector -->
            <div class="mb-4">
              <p class="text-xs font-medium text-slate-500 mb-2">Award trust tags <span class="text-slate-400">(tap to select)</span></p>
              <div class="flex flex-wrap gap-1.5">
                @for (tag of trustTags; track tag.key) {
                  <button type="button" (click)="toggleTag(tag.key)"
                    class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all"
                    [class]="selectedTags().includes(tag.key) ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300 shadow-sm' : 'bg-slate-50 text-slate-500 ring-1 ring-slate-200 hover:bg-slate-100'">
                    <span>{{ tag.emoji }}</span>
                    <span>{{ tag.label }}</span>
                  </button>
                }
              </div>
            </div>
            <button (click)="submitRating(f.id)" [disabled]="ratingScore() === 0 || submittingRating()"
              class="inline-flex items-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50">
              @if (submittingRating()) {
                <mat-icon class="animate-spin mr-2 text-[18px] h-[18px] w-[18px]">refresh</mat-icon>
                Submitting...
              } @else {
                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">favorite</mat-icon>
                Send Shoutout
              }
            </button>
          </div>
        } @else if (hasRated()) {
          <div class="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 mt-6 text-center">
            <span class="text-emerald-700 text-sm font-medium">✅ You've submitted your review. Thank you!</span>
          </div>
        }

        <!-- Chat (only shown when favor is claimed or beyond) -->
        @if (['Claimed', 'Check-in', 'Completed', 'Paid'].includes(f.status)) {
          <div class="mt-6">
            <app-favor-chat [favorId]="f.id" [favorStatus]="f.status" (messageReceived)="onNewMessage()"></app-favor-chat>
          </div>
        }

        <!-- SOS Safety Modal -->
        @if (showSosModal()) {
          <div class="fixed inset-0 z-[100] flex flex-col justify-end sm:items-center sm:justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn" (click)="showSosModal.set(false)">
            <div class="bg-white w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl shadow-2xl p-6 pb-10 sm:pb-6 relative animate-slideUp" (click)="$event.stopPropagation()">
              
              <!-- Handle (Mobile) -->
              <div class="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6 sm:hidden"></div>

              <div class="flex items-center justify-between mb-6">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                    <mat-icon>security</mat-icon>
                  </div>
                  <div>
                    <h3 class="text-lg font-bold text-slate-900">Safety Center</h3>
                    <p class="text-xs text-slate-500">Holler Support &amp; Emergency</p>
                  </div>
                </div>
                <button (click)="showSosModal.set(false)" class="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors">
                  <mat-icon>close</mat-icon>
                </button>
              </div>

              <div class="space-y-3">
                <a href="tel:911" class="w-full flex items-center justify-between p-4 rounded-2xl border-2 border-red-100 hover:border-red-500 bg-red-50 transition-colors group">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-red-500 shadow-inner flex items-center justify-center text-white">
                      <mat-icon>emergency</mat-icon>
                    </div>
                    <div class="text-left">
                      <div class="text-base font-bold text-red-700">Call 911</div>
                      <div class="text-xs font-medium text-red-500">Immediate Danger</div>
                    </div>
                  </div>
                  <mat-icon class="text-red-300 group-hover:text-red-500">chevron_right</mat-icon>
                </a>

                <a href="tel:9104331529" class="w-full flex items-center justify-between p-4 rounded-2xl border-2 border-slate-100 hover:border-slate-300 bg-white transition-colors group">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                      <mat-icon>local_police</mat-icon>
                    </div>
                    <div class="text-left">
                      <div class="text-sm font-bold text-slate-800">Fayetteville Police</div>
                      <div class="text-xs text-slate-500">Non-Emergency Line</div>
                    </div>
                  </div>
                  <mat-icon class="text-slate-300 group-hover:text-slate-500">chevron_right</mat-icon>
                </a>

                <button (click)="shareLocation(f)" class="w-full flex items-center justify-between p-4 rounded-2xl border-2 border-slate-100 hover:border-emerald-300 bg-white hover:bg-emerald-50 transition-colors group">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <mat-icon>share_location</mat-icon>
                    </div>
                    <div class="text-left">
                      <div class="text-sm font-bold text-slate-800">Share Gig Details</div>
                      <div class="text-xs text-slate-500">Send task info to a friend</div>
                    </div>
                  </div>
                  <mat-icon class="text-slate-300 group-hover:text-emerald-500">chevron_right</mat-icon>
                </button>
              </div>
              
              <div class="mt-6 text-center">
                <p class="text-[11px] text-slate-400">If you feel unsafe, leave the area immediately and contact authorities. Your safety is more important than any task.</p>
              </div>
            </div>
          </div>
        }

        <!-- Payment Confirmation Dialog -->
        @if (paymentConfirmFavor()) {
          <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" (click)="paymentConfirmFavor.set(null)">
            <div class="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full" (click)="$event.stopPropagation()">
              <div class="text-center">
                <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 mx-auto mb-5 flex items-center justify-center">
                  <mat-icon class="text-emerald-600 text-3xl">payments</mat-icon>
                </div>
                <h3 class="text-xl font-black text-slate-900 mb-1">Confirm Payment</h3>
                <p class="text-sm text-slate-500 mb-6">You're paying for this task:</p>
                <div class="bg-slate-50 rounded-2xl p-4 mb-6 text-left border border-slate-100">
                  <h4 class="font-bold text-slate-900 mb-1">{{ paymentConfirmFavor()!.title }}</h4>
                  <div class="flex items-center justify-between">
                    <span class="text-xs text-slate-500">{{ paymentConfirmFavor()!.category }}</span>
                    <span class="text-2xl font-black text-emerald-600">{{ '$' + paymentConfirmFavor()!.pay }}</span>
                  </div>
                </div>
                <div class="flex gap-3">
                  <button (click)="paymentConfirmFavor.set(null)"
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

        <!-- Payment Success Celebration -->
        @if (paymentSuccessBanner()) {
          <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center">
              <div class="w-20 h-20 rounded-full bg-emerald-100 mx-auto mb-5 flex items-center justify-center text-4xl">
                🎉
              </div>
              <h3 class="text-2xl font-black text-slate-900 mb-2">Payment Confirmed!</h3>
              <p class="text-sm text-slate-500 mb-2">{{ paymentSuccessBanner()!.title }}</p>
              <p class="text-3xl font-black text-emerald-600 mb-6">{{ '$' + paymentSuccessBanner()!.pay }}</p>
              <div class="bg-emerald-50 rounded-xl p-3 mb-6 border border-emerald-100">
                <p class="text-xs text-emerald-700 font-medium">💚 Your helper has been notified. Leave a shoutout below!</p>
              </div>
              <button (click)="paymentSuccessBanner.set(null); scrollToRating()"
                class="w-full rounded-xl px-4 py-3 text-sm font-bold text-white bg-emerald-600 shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all">
                Leave a Shoutout 💚
              </button>
            </div>
          </div>
        }
      }

      <!-- Floating New Message Alert -->
      @if (showNewMessageAlert()) {
        <button (click)="scrollToChat()" 
          class="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 bg-emerald-600 text-white px-5 py-3 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] shadow-emerald-900/20 font-bold flex items-center gap-2 animate-bounce z-50 ring-4 ring-emerald-50 hover:bg-emerald-700 hover:scale-105 transition-all">
          <mat-icon>chat</mat-icon>
          New Message
        </button>
      }
    </div>
  `
})
export class FavorDetailComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private platformId = inject(PLATFORM_ID);
  private snackBar = inject(MatSnackBar);
  private payment = inject(PaymentService);
  auth = inject(AuthService);

  favor = signal<Favor | null>(null);
  loading = signal(true);
  showSosModal = signal(false);
  steps = ALL_STEPS;
  ratingScore = signal(0);
  reviewText = '';
  submittingRating = signal(false);
  hasRated = signal(false);
  lightboxImage = signal<string | null>(null);
  galleryFilter = signal<'all' | 'before' | 'after'>('all');
  selectedTags = signal<string[]>([]);
  trustTags = TRUST_TAGS;
  paymentConfirmFavor = signal<Favor | null>(null);
  payingFavorId = signal<string | null>(null);
  paymentSuccessBanner = signal<Favor | null>(null);
  showNewMessageAlert = signal(false);

  /** Use booking steps if this favor has a requestedDoerId (Direct Booking) */
  get activeSteps(): string[] {
    const f = this.favor();
    return f?.requestedDoerId ? BOOKING_STEPS : ALL_STEPS;
  }

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const favorId = this.route.snapshot.paramMap.get('id');
      if (favorId) {
        this.loadFavor(favorId);

        // Auto-advance to 'Paid' when returning from Stripe checkout
        const paid = this.route.snapshot.queryParamMap.get('paid');
        if (paid === 'true') {
          this.advanceStatus(favorId, 'Paid');
          // Show success celebration after data loads
          setTimeout(() => {
            const f = this.favor();
            if (f) this.paymentSuccessBanner.set(f);
          }, 1000);
          // Auto-scroll to rating section after celebration
          setTimeout(() => {
            document.querySelector('.rating-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 2500);
        }
      }
    } else {
      this.loading.set(false);
    }
  }

  loadFavor(favorId: string) {
    this.loading.set(true);
    this.api.getFavor(favorId).subscribe({
      next: (data) => {
        this.favor.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  advanceStatus(favorId: string, nextStatus: string) {
    if (!this.auth.requireAuthAndOnboarding()) return;
    this.api.updateFavorStatus(favorId, nextStatus, this.auth.user()?.uid || '').subscribe({
      next: () => {
        this.snackBar.open(
          nextStatus === 'Open' ? 'Task released back to the pool.' : `Status updated to ${nextStatus}!`,
          'OK', { duration: 3000 }
        );
        this.loadFavor(favorId);
      }
    });
  }

  cancelFavor(favorId: string) {
    if (!this.auth.requireAuthAndOnboarding()) return;
    this.api.cancelFavor(favorId, this.auth.user()?.uid || '').subscribe({
      next: () => {
        this.snackBar.open('Task cancelled.', 'OK', { duration: 3000 });
        this.loadFavor(favorId);
      }
    });
  }

  getStepIndex(status: string): number {
    return this.activeSteps.indexOf(status);
  }

  getStatusColor(status: string): string {
    return STATUS_COLORS[status] ?? 'bg-slate-100 text-slate-600 border-slate-300';
  }

  getStatusIcon(status: string): string {
    return STATUS_ICONS[status] ?? 'info';
  }

  getTimelineDot(status: string): string {
    const map: Record<string, string> = {
      'Created': 'bg-slate-400', 'Open': 'bg-green-400', 'Claimed': 'bg-blue-400',
      'Check-in': 'bg-orange-400', 'Completed': 'bg-emerald-400', 'Paid': 'bg-purple-400', 'Cancelled': 'bg-red-400',
    };
    return map[status] ?? 'bg-slate-300';
  }


  requestPayment(favor: Favor) {
    if (!this.auth.requireAuthAndOnboarding()) return;
    this.paymentConfirmFavor.set(favor);
  }

  executePayment() {
    const favor = this.paymentConfirmFavor();
    if (!favor) return;
    this.payingFavorId.set(favor.id);

    this.payment.createCheckoutSession(
      favor.id, favor.pay, favor.title, this.auth.user()?.uid || ''
    ).subscribe({
      next: (data) => {
        this.paymentConfirmFavor.set(null);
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
          this.advanceStatus(favor.id, 'Paid');
          this.paymentConfirmFavor.set(null);
          this.payingFavorId.set(null);
          this.paymentSuccessBanner.set(favor);
          this.loadFavor(favor.id);
        } else {
          this.payingFavorId.set(null);
          this.paymentConfirmFavor.set(null);
          this.snackBar.open(msg, 'OK', { duration: 4000 });
        }
      }
    });
  }

  scrollToRating() {
    setTimeout(() => {
      document.querySelector('.rating-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  }

  scrollToChat() {
    this.showNewMessageAlert.set(false);
    document.querySelector('app-favor-chat')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  onNewMessage() {
    if (!isPlatformBrowser(this.platformId)) return;
    const chatEl = document.querySelector('app-favor-chat');
    if (chatEl) {
      const rect = chatEl.getBoundingClientRect();
      const isInViewport = rect.top >= 0 && rect.bottom <= window.innerHeight;
      if (!isInViewport) {
        this.showNewMessageAlert.set(true);
      }
    }
  }

  async shareTask(favor: Favor) {
    const url = `${window.location.origin}/favor/${favor.id}`;
    const text = `💰 $${favor.pay} — ${favor.title} (${favor.category}) on Just Holler! Can you help?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `Holler: ${favor.title}`, text, url });
      } catch { /* user cancelled */ }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        this.snackBar.open('Link copied to clipboard!', 'OK', { duration: 2500 });
      } catch {
        this.snackBar.open('Could not share. Try copying the URL.', 'OK', { duration: 3000 });
      }
    }
  }

  flagTask(favor: Favor) {
    if (!this.auth.requireAuthAndOnboarding()) return;
    
    const reason = prompt('Why are you flagging this task? (e.g., Inappropriate, Spam, Unsafe, Harassment)');
    if (!reason || reason.trim() === '') return;
    
    const uid = this.auth.user()?.uid;
    if (!uid) return;
    
    this.api.flagFavor(favor.id, uid, reason).subscribe({
      next: () => {
        this.snackBar.open('Task flagged for review. Our team will investigate.', 'OK', { duration: 4000 });
      },
      error: () => {
        this.snackBar.open('Failed to flag task. Please try again.', 'OK', { duration: 3000 });
      }
    });
  }

  // --- Gallery helpers ---
  hasBefore(f: Favor): boolean {
    return !!f.images?.some(img => img.role === 'before' || img.role === 'general');
  }

  hasAfter(f: Favor): boolean {
    return !!f.images?.some(img => img.role === 'after');
  }

  getFilteredImages(f: Favor): { url: string; role: string }[] {
    if (!f.images) return [];
    const filter = this.galleryFilter();
    if (filter === 'all') return f.images;
    if (filter === 'before') return f.images.filter(img => img.role === 'before' || img.role === 'general');
    return f.images.filter(img => img.role === 'after');
  }

  onAfterPhotoSelected(event: Event, favorId: string) {
    const files = (event.target as HTMLInputElement).files;
    if (!files || files.length === 0) return;
    const images: string[] = [];
    let loaded = 0;
    const toProcess = Array.from(files).slice(0, 4);
    for (const file of toProcess) {
      if (file.size > 5 * 1024 * 1024) continue;
      const reader = new FileReader();
      reader.onload = () => {
        images.push(reader.result as string);
        loaded++;
        if (loaded === toProcess.length) {
          fetch(`/api/favors/${favorId}/after-photos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ images, userId: this.auth.user()?.uid }),
          }).then(() => {
            this.snackBar.open('Completion photos added! 📸', 'OK', { duration: 3000 });
            this.loadFavor(favorId);
          }).catch(() => {
            this.snackBar.open('Failed to upload photos.', 'OK', { duration: 3000 });
          });
        }
      };
      reader.readAsDataURL(file);
    }
  }

  toggleTag(key: string) {
    const current = this.selectedTags();
    if (current.includes(key)) {
      this.selectedTags.set(current.filter(k => k !== key));
    } else {
      this.selectedTags.set([...current, key]);
    }
  }

  submitRating(favorId: string) {
    if (!this.auth.requireAuthAndOnboarding()) return;
    const uid = this.auth.user()?.uid;
    if (!uid || this.ratingScore() === 0) return;
    this.submittingRating.set(true);
    fetch(`/api/favors/${favorId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        score: this.ratingScore(),
        review: this.reviewText,
        fromUserId: uid,
        trustTags: this.selectedTags(),
      }),
    }).then(r => r.json()).then(() => {
      this.submittingRating.set(false);
      this.hasRated.set(true);
      this.snackBar.open('Shoutout sent! 💚 Thanks for helping the community.', 'OK', { duration: 4000 });
    }).catch(() => {
      this.submittingRating.set(false);
      this.snackBar.open('Failed to submit review.', 'OK', { duration: 3000 });
    });
  }

  shareLocation(f: Favor) {
    if (navigator.share) {
      const role = this.auth.user()?.uid === f.askerId ? 'Homeowner' : 'Helper';
      const otherPerson = role === 'Homeowner' ? f.doerName || 'a helper' : f.askerName || 'a homeowner';
      navigator.share({
        title: 'Holler Gig Safety Share',
        text: `I'm at a Holler gig as a ${role}.\nLocation: ${f.location}\nWith: ${otherPerson}\nTask: ${f.title}`,
        url: window.location.href,
      }).catch(console.error);
    } else {
      this.snackBar.open('Sharing not supported on this device. Copy the URL instead.', 'OK', { duration: 3000 });
    }
  }

  getExpectations(categoryName: string): string[] {
    return CATEGORIES.find(c => c.name === categoryName)?.expectations || [];
  }
}

