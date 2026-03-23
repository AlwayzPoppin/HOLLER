import { Injectable, inject, PLATFORM_ID, signal, NgZone } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, Messaging } from 'firebase/messaging';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private zone = inject(NgZone);
  private messaging: Messaging | null = null;

  readonly permissionGranted = signal(false);
  readonly fcmToken = signal<string | null>(null);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      try {
        const app: FirebaseApp = getApps().length ? getApp() : initializeApp(environment.firebase);
        this.messaging = getMessaging(app);

        // Register the service worker for background notifications
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('/firebase-messaging-sw.js')
            .then(reg => console.log('[FCM] Service worker registered:', reg.scope))
            .catch(err => console.warn('[FCM] SW registration failed:', err));
        }

        // Listen for foreground messages — show native notification with deep-link
        onMessage(this.messaging, (payload) => {
          console.log('[FCM] Foreground message:', payload);
          if (Notification.permission === 'granted' && payload.notification) {
            const notification = new Notification(payload.notification.title || '📌 New Task!', {
              body: payload.notification.body,
              icon: '/icons/holler-logo.jpg',
              tag: payload.data?.['favorId'] || 'holler-notification',
            });

            // Deep-link on click: navigate to the task
            const url = payload.data?.['url'];
            if (url) {
              notification.onclick = () => {
                window.focus();
                this.zone.run(() => this.router.navigateByUrl(url));
                notification.close();
              };
            }
          }
        });
      } catch {
        // Messaging not supported (e.g., no service worker)
      }
    }
  }

  async requestPermission(userId?: string): Promise<string | null> {
    if (!this.messaging) return null;
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        this.permissionGranted.set(true);
        const token = await getToken(this.messaging, {
          vapidKey: 'BOoZCFbxmxIZCne6Prvk5JtlW-32lEPOForGlyhTd0uN5VlPAdhp-F6MOwww9YUu4OM3V90xgpt0nGs3PtJoXng'
        });
        this.fcmToken.set(token);

        // Persist token to server for targeted push notifications
        if (userId && token) {
          fetch(`/api/users/${userId}/fcm-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, userId }),
          }).catch(() => console.warn('[FCM] Failed to persist token.'));
        }

        return token;
      }
      return null;
    } catch {
      return null;
    }
  }
}
