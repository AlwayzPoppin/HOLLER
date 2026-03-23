import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private platformId = inject(PLATFORM_ID);
  private http = inject(HttpClient);

  createCheckoutSession(favorId: string, amount: number, title: string, userId: string): Observable<{ url: string }> {
    return this.http.post<{ url: string }>('/api/payments/checkout', {
      favorId,
      amount,
      title,
      userId,
    });
  }

  redirectToCheckout(url: string): void {
    if (isPlatformBrowser(this.platformId)) {
      window.location.href = url;
    }
  }

  createConnectAccount(userId: string): Observable<{ url: string }> {
    return this.http.post<{ url: string }>('/api/payments/connect-onboarding', { userId });
  }

  requestPayout(userId: string, amount: number): Observable<{ success: boolean; payoutId?: string }> {
    return this.http.post<{ success: boolean; payoutId?: string }>('/api/payments/payout', { userId, amount });
  }
}
