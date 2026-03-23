import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { NEIGHBORHOOD_NAMES, findNearestNeighborhood } from '../../constants/neighborhoods';
import { MatIconModule } from '@angular/material/icon';
import { Favor } from '../../models/favor.model';
import { CATEGORIES, CATEGORY_PLACEHOLDER_MAP } from '../../constants/categories';
import { AnalyticsService } from '../../services/analytics.service';
import { ImageOptimizerService } from '../../services/image-optimizer.service';

const CATEGORY_PLACEHOLDERS = CATEGORY_PLACEHOLDER_MAP;

const TOP_NEIGHBORHOODS = ['Haymount', 'Westover', 'Cape Fear', 'Terry Sanford'];

@Component({
  selector: 'app-request-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="max-w-2xl mx-auto p-4 sm:p-6">
      <!-- Header with larger back button -->
      <div class="mb-8 flex items-center gap-3">
        <a routerLink="/" class="inline-flex items-center gap-1 px-3 py-2 -ml-3 rounded-xl hover:bg-slate-100 transition-colors text-slate-500">
          <mat-icon class="text-[20px] h-[20px] w-[20px]">arrow_back</mat-icon>
          <span class="text-sm font-medium">Cancel</span>
        </a>
        <div class="flex-1">
          <h1 class="text-2xl font-extrabold tracking-tight text-slate-900">Post a Task</h1>
        </div>
      </div>

      @if (bookingProName()) {
        <div class="mb-5 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <span class="text-lg">📅</span>
          <div>
            <p class="text-sm font-semibold text-emerald-800">Direct Booking with {{ bookingProName() }}</p>
            <p class="text-xs text-emerald-600">This request will be sent directly to them for confirmation.</p>
          </div>
        </div>
      }

      @if (submitted()) {
        <div class="text-center py-16 px-8 bg-gradient-to-b from-emerald-50 to-slate-50 rounded-2xl border border-emerald-200 animate-fade-in">
          <div class="text-5xl mb-4">📣</div>
          <h3 class="text-xl font-bold text-slate-900 mb-1">Task Posted!</h3>
          <p class="text-slate-500">Your task is now live for helpers to claim.</p>
        </div>
      } @else {
        <form [formGroup]="favorForm" (ngSubmit)="onSubmit()" class="space-y-5 bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200">
          
          <!-- Title -->
          <div>
            <label for="title" class="block text-sm font-semibold text-slate-900 mb-1.5">Task Title</label>
            <input type="text" id="title" formControlName="title" placeholder="e.g., Pick up dry cleaning"
              class="block w-full rounded-xl border-0 py-3 px-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm transition-shadow">
          </div>

          <!-- Category + Pay (2-column grid) -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="category" class="block text-sm font-semibold text-slate-900 mb-1.5">Category</label>
              <select id="category" formControlName="category"
                class="block w-full rounded-xl border-0 py-3 px-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm bg-white transition-shadow">
                <option value="" disabled selected>Select</option>
                @for (cat of categories; track cat.name) {
                  <option [value]="cat.name">{{ cat.emoji }} {{ cat.name }}</option>
                }
              </select>
            </div>

            <div>
              <label for="pay" class="block text-sm font-semibold text-slate-900 mb-1.5">Pay</label>
              <div class="relative">
                <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                  <span class="text-slate-500 sm:text-sm font-medium">$</span>
                </div>
                <input type="number" id="pay" formControlName="pay" placeholder="25" min="5" max="500"
                  class="block w-full rounded-xl border-0 py-3 pl-8 pr-4 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm transition-shadow">
              </div>
              @if (favorForm.get('pay')?.touched && favorForm.get('pay')?.errors) {
                <p class="text-xs text-red-500 mt-1">Must be between $5 and $500</p>
              } @else {
                <p class="text-xs text-slate-400 mt-1">$5 – $500 · Most tasks pay $20–$50</p>
              }
            </div>
          </div>

          <!-- Category Expectations -->
          @if (getSelectedExpectations().length > 0) {
            <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mt-2 mb-4">
              <h4 class="text-xs font-bold text-blue-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <mat-icon class="text-[16px] h-[16px] w-[16px]">info</mat-icon>
                What to Expect
              </h4>
              <ul class="space-y-1.5">
                @for (exp of getSelectedExpectations(); track exp) {
                  <li class="flex items-start gap-2 text-sm text-blue-700">
                    <span class="mt-0.5 text-[10px]">✅</span>
                    <span>{{ exp }}</span>
                  </li>
                }
              </ul>
            </div>
          }

          <!-- Description with dynamic placeholder -->
          <div>
            <label for="description" class="block text-sm font-semibold text-slate-900 mb-1.5">Details</label>
            <textarea id="description" formControlName="description" rows="3" 
              [placeholder]="getDescriptionPlaceholder()"
              class="block w-full rounded-xl border-0 py-3 px-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm transition-shadow"></textarea>
          </div>

          <!-- Photo Upload (Multi) -->
          <div>
            <label class="block text-sm font-semibold text-slate-900 mb-2">Photos <span class="font-normal text-slate-400">(up to 4, optional)</span></label>
            <input type="file" accept="image/*" (change)="onImageSelected($event)" class="hidden" #fileInput multiple>
            <div class="flex flex-wrap gap-2">
              @for (img of imagePreviews(); track $index) {
                <div class="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                  <img [src]="img" alt="Photo" class="w-full h-full object-cover">
                  <button type="button" (click)="removeImage($index)"
                    class="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center shadow-md hover:bg-red-600 transition-colors">
                    <mat-icon class="text-[12px] h-[12px] w-[12px]">close</mat-icon>
                  </button>
                </div>
              }
              @if (imagePreviews().length < 4) {
                <button type="button" (click)="fileInput.click()"
                  class="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center hover:border-emerald-400 hover:bg-emerald-50/30 transition-all cursor-pointer">
                  <mat-icon class="text-slate-400 text-[20px] h-[20px] w-[20px]">add_a_photo</mat-icon>
                  <span class="text-[9px] text-slate-400 mt-0.5">{{ imagePreviews().length === 0 ? 'Add' : 'More' }}</span>
                </button>
              }
            </div>
          </div>

          <!-- Neighborhood -->
          <div>
            <label class="block text-sm font-semibold text-slate-900 mb-2">Neighborhood</label>
            <!-- Quick-pick chips -->
            <div class="flex flex-wrap gap-2 mb-3">
              <button type="button" (click)="useMyLocation()" [disabled]="detectingLocation()"
                class="rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition-all bg-blue-50 text-blue-700 ring-blue-200 hover:bg-blue-100 disabled:opacity-60">
                @if (detectingLocation()) {
                  ⏳ Detecting...
                } @else {
                  📍 Use My Location
                }
              </button>
              @for (hood of topNeighborhoods; track hood) {
                <button type="button" (click)="selectNeighborhood(hood); customLocation.set(false)"
                  [class]="!customLocation() && favorForm.get('location')?.value === hood
                    ? 'bg-emerald-600 text-white ring-emerald-600'
                    : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'"
                  class="rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition-all">
                  📍 {{ hood }}
                </button>
              }
              <button type="button" (click)="customLocation.set(true); favorForm.patchValue({ location: '' })"
                [class]="customLocation()
                  ? 'bg-emerald-600 text-white ring-emerald-600'
                  : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'"
                class="rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition-all">
                ✏️ Custom
              </button>
            </div>
            @if (customLocation()) {
              <div class="relative">
                <input type="text" [value]="addressQuery" (input)="onAddressInput($event)" placeholder="Start typing an address in Fayetteville..."
                  class="block w-full rounded-xl border-0 py-3 px-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm transition-shadow">
                @if (addressSuggestions().length > 0) {
                  <div class="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    @for (suggestion of addressSuggestions(); track suggestion.place_id) {
                      <button type="button" (click)="selectAddress(suggestion)"
                        class="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors border-b border-slate-100 last:border-0">
                        <span class="font-medium">{{ suggestion.shortName }}</span>
                        <span class="text-xs text-slate-400 block">{{ suggestion.display_name }}</span>
                      </button>
                    }
                  </div>
                }
                @if (searchingAddress()) {
                  <div class="absolute right-3 top-3">
                    <mat-icon class="animate-spin text-slate-400 text-[18px] h-[18px] w-[18px]">refresh</mat-icon>
                  </div>
                }
              </div>
            } @else {
              <!-- Full dropdown for other neighborhoods -->
              <select id="location" formControlName="location"
                class="block w-full rounded-xl border-0 py-3 px-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm bg-white transition-shadow">
                <option value="" disabled selected>Or select another...</option>
                @for (hood of neighborhoods; track hood) {
                  <option [value]="hood">{{ hood }}</option>
                }
              </select>
            }
          </div>

          <!-- Schedule Section -->
          <div>
            <label class="block text-sm font-semibold text-slate-900 mb-2">When?</label>
            <div class="flex items-center gap-3 mb-3">
              <div class="flex bg-slate-100 p-1 rounded-xl">
                <button type="button" (click)="isScheduled.set(false)"
                  [class]="!isScheduled() ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'"
                  class="px-4 py-2 rounded-lg text-sm font-medium transition-all">
                  ⚡ ASAP
                </button>
                <button type="button" (click)="isScheduled.set(true)"
                  [class]="isScheduled() ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'"
                  class="px-4 py-2 rounded-lg text-sm font-medium transition-all">
                  📅 Schedule
                </button>
              </div>
            </div>

            @if (isScheduled()) {
              <!-- Horizontal Date Scroller -->
              <div class="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2 scrollbar-hide">
                @for (day of nextDays; track day.iso; let i = $index) {
                  <button type="button" (click)="selectedDate.set(day.iso)"
                    class="flex-shrink-0 flex flex-col items-center px-3 py-2.5 rounded-xl border-2 transition-all duration-200 min-w-[64px]"
                    [class]="selectedDate() === day.iso
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-200 scale-105'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'">
                    <span class="text-[10px] font-bold uppercase tracking-wide"
                      [class]="selectedDate() === day.iso ? 'text-emerald-100' : 'text-slate-400'">{{ day.dayName }}</span>
                    <span class="text-lg font-bold">{{ day.dayNum }}</span>
                    <span class="text-[10px]"
                      [class]="selectedDate() === day.iso ? 'text-emerald-100' : 'text-slate-400'">{{ day.month }}</span>
                  </button>
                }
              </div>

              <!-- Recurring Toggle -->
              <div class="mt-4 bg-amber-50 rounded-xl border border-amber-200 p-4">
                <label class="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" [checked]="isRecurring()" (change)="isRecurring.set(!isRecurring())"
                    class="w-5 h-5 rounded-lg border-amber-300 text-amber-600 focus:ring-amber-500 accent-amber-600">
                  <div class="flex-1">
                    <span class="text-sm font-semibold text-amber-900">Make this recurring</span>
                    <span class="ml-2 inline-flex items-center rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">SAVE 5%</span>
                  </div>
                </label>
                @if (isRecurring()) {
                  <div class="flex gap-2 mt-3">
                    @for (freq of recurringOptions; track freq.value) {
                      <button type="button" (click)="recurringFreq.set(freq.value)"
                        class="flex-1 rounded-xl px-3 py-2 text-sm font-medium border-2 transition-all"
                        [class]="recurringFreq() === freq.value
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-amber-800 border-amber-200 hover:border-amber-300'">
                        {{ freq.label }}
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>

          <!-- Submit -->
          <div class="pt-4">
            <button type="submit" [disabled]="favorForm.invalid || submitting() || (isScheduled() && !selectedDate())"
              class="flex w-full justify-center items-center rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all">
              @if (submitting()) {
                <mat-icon class="animate-spin mr-2 h-5 w-5">refresh</mat-icon>
                Posting...
              } @else if (isScheduled() && selectedDate()) {
                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">event</mat-icon>
                Schedule Task
              } @else {
                <mat-icon class="mr-2 text-[18px] h-[18px] w-[18px]">campaign</mat-icon>
                Post Task
              }
            </button>
            @if (isScheduled() && selectedDate()) {
              <p class="text-center text-xs text-slate-400 mt-2">
                Scheduled for {{ formatSelectedDate() }}{{ isRecurring() ? ' · Recurring ' + getRecurringLabel() : '' }}
              </p>
            }
          </div>
        </form>
      }
    </div>
  `,
  styles: [`
    .animate-fade-in {
      animation: fadeIn 0.4s ease-out;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class RequestFormComponent {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private auth = inject(AuthService);
  private analytics = inject(AnalyticsService);
  private imageOptimizer = inject(ImageOptimizerService);

  private route = inject(ActivatedRoute);

  submitting = signal(false);
  submitted = signal(false);
  customLocation = signal(false);
  detectingLocation = signal(false);
  bookingProId = signal<string | null>(null);
  bookingProName = signal<string | null>(null);
  imagePreviews = signal<string[]>([]);
  private imageBase64List: string[] = [];
  addressSuggestions = signal<any[]>([]);
  searchingAddress = signal(false);
  addressQuery = '';
  private searchTimeout: any;

  // --- Scheduling ---
  isScheduled = signal(false);
  isRecurring = signal(false);
  selectedDate = signal('');
  recurringFreq = signal('biweekly');
  recurringOptions = [
    { value: 'weekly', label: 'Weekly' },
    { value: 'biweekly', label: 'Every 2 Weeks' },
    { value: 'monthly', label: 'Monthly' },
  ];

  // Generate next 14 days for date scroller
  nextDays = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1); // Start from tomorrow
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      iso: d.toISOString().split('T')[0],
      dayName: dayNames[d.getDay()],
      dayNum: d.getDate(),
      month: monthNames[d.getMonth()],
    };
  });

  neighborhoods = NEIGHBORHOOD_NAMES;
  topNeighborhoods = TOP_NEIGHBORHOODS;
  categories = CATEGORIES;

  favorForm = this.fb.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    category: ['', Validators.required],
    pay: [null, [Validators.required, Validators.min(5), Validators.max(500)]],
    location: ['', Validators.required],
    notifyFavoritesFirst: [false]
  });

  getSelectedExpectations(): string[] {
    const catName = this.favorForm.get('category')?.value;
    return this.categories.find(c => c.name === catName)?.expectations || [];
  }

  constructor() {
    // Check for direct booking query params
    const proId = this.route.snapshot.queryParamMap.get('proId');
    const proName = this.route.snapshot.queryParamMap.get('proName');
    const profession = this.route.snapshot.queryParamMap.get('profession');
    const rate = this.route.snapshot.queryParamMap.get('rate');
    if (proId && proName) {
      this.bookingProId.set(proId);
      this.bookingProName.set(proName);
      if (profession) this.favorForm.patchValue({ category: 'Other', title: `${profession} Appointment` });
      if (rate) this.favorForm.patchValue({ pay: +rate as any });
    }
  }

  formatSelectedDate(): string {
    if (!this.selectedDate()) return '';
    const d = new Date(this.selectedDate() + 'T12:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  }

  getRecurringLabel(): string {
    return this.recurringOptions.find(o => o.value === this.recurringFreq())?.label || '';
  }

  getDescriptionPlaceholder(): string {
    const cat = this.favorForm.get('category')?.value;
    return (cat && CATEGORY_PLACEHOLDERS[cat]) || 'Describe what you need help with...';
  }

  useMyLocation() {
    if (!navigator.geolocation) {
      this.snackBar.open('Geolocation not supported by your browser.', 'Dismiss', { duration: 3000 });
      return;
    }
    this.detectingLocation.set(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { name, distanceKm } = findNearestNeighborhood(pos.coords.latitude, pos.coords.longitude);
        if (distanceKm < 15) {
          this.selectNeighborhood(name);
          this.customLocation.set(false);
          this.snackBar.open(`📍 Detected: ${name}`, 'OK', { duration: 2500 });
        } else {
          this.customLocation.set(true);
          this.favorForm.patchValue({ location: `Near ${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}` });
          this.snackBar.open('You\'re outside Fayetteville — using custom location.', 'OK', { duration: 3000 });
        }
        this.detectingLocation.set(false);
      },
      () => {
        this.snackBar.open('Location access denied. Please select manually.', 'Dismiss', { duration: 3000 });
        this.detectingLocation.set(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  selectNeighborhood(hood: string) {
    this.favorForm.patchValue({ location: hood });
  }

  toggleFavorites() {
    const current = this.favorForm.get('notifyFavoritesFirst')?.value;
    this.favorForm.patchValue({ notifyFavoritesFirst: !current });
  }

  /** Debounced address search via Nominatim (OpenStreetMap) — free, no API key */
  onAddressInput(event: Event) {
    const query = (event.target as HTMLInputElement).value;
    this.addressQuery = query;
    clearTimeout(this.searchTimeout);
    if (query.length < 3) {
      this.addressSuggestions.set([]);
      return;
    }
    this.searchTimeout = setTimeout(() => this.searchAddress(query), 350);
  }

  private async searchAddress(query: string) {
    this.searchingAddress.set(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Fayetteville, NC')}&limit=5&addressdetails=1`;
      const resp = await fetch(url, { headers: { 'User-Agent': 'HollerApp/1.0' } });
      const results = await resp.json();
      this.addressSuggestions.set(results.map((r: any) => ({
        ...r,
        shortName: r.address?.road
          ? `${r.address.house_number || ''} ${r.address.road}`.trim()
          : r.display_name.split(',')[0],
      })));
    } catch {
      this.addressSuggestions.set([]);
    }
    this.searchingAddress.set(false);
  }

  selectAddress(suggestion: any) {
    this.favorForm.patchValue({ location: suggestion.shortName });
    this.addressQuery = suggestion.shortName;
    this.addressSuggestions.set([]);
  }

  onSubmit() {
    if (this.favorForm.valid) {
      this.submitting.set(true);

      const formValue = this.favorForm.value;
      const newFavor: Partial<Favor> & { askerId: string; requestedDoerId?: string; scheduledDate?: string; recurring?: boolean; recurringFreq?: string } = {
        title: formValue.title || '',
        description: formValue.description || '',
        category: formValue.category || '',
        pay: this.isRecurring() ? Math.round((formValue.pay || 0) * 0.95) : (formValue.pay || 0),
        location: formValue.location || '',
        notifyFavoritesFirst: formValue.notifyFavoritesFirst || false,
        askerId: this.auth.user()?.uid || '',
      };

      // Scheduling
      if (this.isScheduled() && this.selectedDate()) {
        (newFavor as any).scheduledDate = this.selectedDate();
        (newFavor as any).status = 'Scheduled';
        if (this.isRecurring()) {
          (newFavor as any).recurring = true;
          (newFavor as any).recurringFreq = this.recurringFreq();
        }
      }

      // Direct booking: attach requested pro and set initial status
      if (this.bookingProId()) {
        newFavor.requestedDoerId = this.bookingProId()!;
        (newFavor as any).status = 'Requested';
      }


      this.api.postFavor(newFavor).subscribe({
        next: (createdFavor: any) => {
          // Upload images if selected
          if (this.imageBase64List.length > 0 && createdFavor?.id) {
            fetch(`/api/favors/${createdFavor.id}/images`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ images: this.imageBase64List, userId: this.auth.user()?.uid, role: 'general' }),
            }).catch(() => {});
          }
          this.submitting.set(false);
          this.submitted.set(true);
          // Track task posted event
          this.analytics.taskPosted({ category: newFavor.category || '', pay: newFavor.pay || 0, neighborhood: newFavor.location || '' });
          const msg = this.isScheduled() ? `📅 Task scheduled for ${this.formatSelectedDate()}!` : 'Task Posted!';
          this.snackBar.open(msg, 'OK', { duration: 3000 });
          setTimeout(() => this.router.navigate(['/']), 1500);
        },
        error: () => {
          this.snackBar.open('Failed to post task. Please try again.', 'Dismiss', { duration: 4000 });
          this.submitting.set(false);
        }
      });
    }
  }

  async onImageSelected(event: Event) {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    const remaining = 4 - this.imagePreviews().length;
    const toProcess = Array.from(files).slice(0, remaining);
    for (const file of toProcess) {
      if (file.size > 15 * 1024 * 1024) {
        this.snackBar.open('Each image must be under 15MB.', 'OK', { duration: 3000 });
        continue;
      }
      try {
        const compressedUrl = await this.imageOptimizer.compressFile(file, 1080, 1080, 0.75);
        this.imagePreviews.update(prev => [...prev, compressedUrl]);
        this.imageBase64List.push(compressedUrl);
      } catch (e) {
        console.warn('Failed to compress image:', e);
      }
    }
    // Reset input so same file can be selected again
    (event.target as HTMLInputElement).value = '';
  }

  removeImage(index: number) {
    this.imagePreviews.update(prev => prev.filter((_, i) => i !== index));
    this.imageBase64List.splice(index, 1);
  }
}
