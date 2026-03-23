import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { getAnalytics, logEvent, Analytics, setUserId, setUserProperties } from 'firebase/analytics';
import { getApp } from 'firebase/app';

/**
 * AnalyticsService — Firebase Analytics wrapper for Holler marketplace events.
 *
 * Custom events tracked:
 * - sign_up / login — user acquisition
 * - task_posted — supply side (homeowners posting gigs)
 * - task_claimed — demand side (helpers claiming gigs)
 * - task_completed / task_paid — marketplace health
 * - pro_mode_enabled — professional conversion
 * - rating_submitted — community engagement
 * - badge_requested — trust system engagement
 * - portfolio_uploaded — professional engagement
 */
@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private platformId = inject(PLATFORM_ID);
  private analytics: Analytics | null = null;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      try {
        this.analytics = getAnalytics(getApp());
      } catch {
        console.warn('Analytics not available');
      }
    }
  }

  /** Identify the user for all subsequent events */
  identify(uid: string, properties?: Record<string, string>) {
    if (!this.analytics) return;
    setUserId(this.analytics, uid);
    if (properties) {
      setUserProperties(this.analytics, properties);
    }
  }

  /** Track a custom event */
  private track(eventName: string, params?: Record<string, any>) {
    if (!this.analytics) return;
    logEvent(this.analytics, eventName, params);
  }

  // ─── User Acquisition ────────────────────────────────

  signUp(method: 'google' | 'email') {
    this.track('sign_up', { method });
  }

  login(method: 'google' | 'email') {
    this.track('login', { method });
  }

  // ─── Task Lifecycle ──────────────────────────────────

  taskPosted(params: { category: string; pay: number; neighborhood: string }) {
    this.track('task_posted', params);
  }

  taskClaimed(params: { taskId: string; category: string; pay: number }) {
    this.track('task_claimed', params);
  }

  taskCompleted(params: { taskId: string; pay: number }) {
    this.track('task_completed', params);
  }

  taskPaid(params: { taskId: string; pay: number }) {
    this.track('task_paid', { ...params, value: params.pay, currency: 'USD' });
  }

  // ─── Marketplace Engagement ──────────────────────────

  proModeEnabled() {
    this.track('pro_mode_enabled');
  }

  ratingSubmitted(params: { score: number; trustTagCount: number }) {
    this.track('rating_submitted', params);
  }

  badgeRequested(params: { badgeType: string }) {
    this.track('badge_requested', params);
  }

  portfolioUploaded(params: { imageCount: number }) {
    this.track('portfolio_uploaded', params);
  }

  // ─── Navigation ──────────────────────────────────────

  screenView(screenName: string) {
    this.track('screen_view', { firebase_screen: screenName });
  }
}
