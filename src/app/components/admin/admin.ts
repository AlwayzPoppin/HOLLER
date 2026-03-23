import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="max-w-3xl mx-auto px-4 py-8">
      <h1 class="text-2xl font-bold mb-6 text-slate-900">Admin Dashboard</h1>
      
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 class="text-lg font-semibold mb-4 text-slate-900">Pending Verifications</h2>
        
        @if (loading) {
          <p class="text-slate-500">Loading...</p>
        } @else if (requests.length === 0) {
          <p class="text-slate-500">No pending verification requests.</p>
        } @else {
          <div class="space-y-4">
            @for (req of requests; track req.id) {
              <div class="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                  <div class="flex items-center gap-2 mb-1">
                    <span class="px-2 py-0.5 rounded text-xs font-bold"
                      [class.bg-emerald-100]="req.badgeType === 'student'"
                      [class.text-emerald-700]="req.badgeType === 'student'"
                      [class.bg-blue-100]="req.badgeType === 'military'"
                      [class.text-blue-700]="req.badgeType === 'military'"
                      [class.bg-purple-100]="req.badgeType === 'pro'"
                      [class.text-purple-700]="req.badgeType === 'pro'">
                      {{ req.badgeType | uppercase }}
                    </span>
                    <span class="text-sm font-medium text-slate-900">{{ req.userName }}</span>
                  </div>
                  <p class="text-sm text-slate-600">Evidence: {{ req.evidence }}</p>
                  <p class="text-xs text-slate-400 mt-1">Submitted: {{ req.createdAt | date }}</p>
                </div>
                <div class="flex gap-2">
                  <button (click)="deny(req.id)" class="px-3 py-1.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors border border-red-200">
                    Deny
                  </button>
                  <button (click)="approve(req.id)" class="px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-sm">
                    Approve
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class AdminComponent implements OnInit {
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);
  auth = inject(AuthService);
  
  requests: any[] = [];
  loading = true;

  ngOnInit() {
    this.loadRequests();
  }

  loadRequests() {
    this.http.get<any[]>('/api/admin/verifications').subscribe({
      next: (data) => {
        this.requests = data.filter(r => r.status === 'pending');
        this.loading = false;
      },
      error: () => {
        this.snackBar.open('Error loading verifications. Are you an admin?', 'OK');
        this.loading = false;
      }
    });
  }

  approve(id: string) {
    this.http.post(`/api/admin/verifications/${id}/approve`, {}).subscribe({
      next: () => {
        this.snackBar.open('Approved', 'OK', { duration: 2000 });
        this.loadRequests();
      },
      error: () => this.snackBar.open('Error approving', 'OK', { duration: 2000 })
    });
  }

  deny(id: string) {
    this.http.post(`/api/admin/verifications/${id}/deny`, {}).subscribe({
      next: () => {
        this.snackBar.open('Denied', 'OK', { duration: 2000 });
        this.loadRequests();
      },
      error: () => this.snackBar.open('Error denying', 'OK', { duration: 2000 })
    });
  }
}
