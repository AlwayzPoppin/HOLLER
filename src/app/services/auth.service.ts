import { Injectable, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { environment } from '../../environments/environment';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  hasCompletedOnboarding?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;

  readonly user = signal<AppUser | null>(null);
  readonly loading = signal(true);
  readonly syncing = signal(false);
  readonly syncError = signal<string | null>(null);
  readonly isLoggedIn = computed(() => !!this.user());
  readonly isReady = computed(() => !this.loading() && !this.syncing());

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.app = initializeApp(environment.firebase);
      this.auth = getAuth(this.app);

      // Enable App Check debug mode for localhost
      if (location.hostname === 'localhost') {
        (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
      }

      // Initialize App Check with reCAPTCHA v3
      initializeAppCheck(this.app, {
        provider: new ReCaptchaV3Provider('6LeBwYwsAAAAABrvK9v1A743DqD8LrzFD-PaI3sL'),
        isTokenAutoRefreshEnabled: true,
      });

      // Initialize Analytics
      try {
        import('firebase/analytics').then(({ getAnalytics }) => getAnalytics(this.app!));
      } catch {}

      // Firebase ready

      onAuthStateChanged(this.auth, (firebaseUser: FirebaseUser | null) => {
        if (firebaseUser) {
          this.user.set({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          });
          // Sync Firebase UID with local db.json user (Identity Bridge — with retry)
          this.syncWithRetry({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
          });
        } else {
          this.user.set(null);
        }
        this.loading.set(false);
      });
    } else {
      this.loading.set(false);
    }
  }

  async signInWithGoogle(): Promise<void> {
    if (!this.auth) return;
    const provider = new GoogleAuthProvider();
    await signInWithPopup(this.auth, provider);
  }

  async signInWithEmail(email: string, password: string): Promise<void> {
    if (!this.auth) return;
    await signInWithEmailAndPassword(this.auth, email, password);
  }

  async signUpWithEmail(email: string, password: string, displayName: string): Promise<void> {
    if (!this.auth) return;
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    await updateProfile(cred.user, { displayName });
    // Wait for sync to finish so signals are updated before navigation
    await this.syncWithRetry({
      uid: cred.user.uid,
      displayName,
      email: cred.user.email
    });
  }

  async logout(): Promise<void> {
    if (!this.auth) return;
    await signOut(this.auth);
    this.router.navigate(['/login']);
  }

  /** Identity Bridge sync with exponential backoff retry (3 attempts) */
  private async syncWithRetry(payload: { uid: string; displayName: string | null; email: string | null }, attempt = 1): Promise<void> {
    const MAX_RETRIES = 3;
    this.syncing.set(true);
    try {
      const resp = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error(`Sync failed: ${resp.status}`);
      const dbUser = await resp.json();
      
      // Update global user signal with database state
      const current = this.user();
      if (current) {
        this.user.set({
          ...current,
          hasCompletedOnboarding: dbUser.hasCompletedOnboarding,
        });
      }
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
        await new Promise(r => setTimeout(r, delay));
        return this.syncWithRetry(payload, attempt + 1);
      }
      console.warn('[Holler] Identity Bridge sync failed after 3 attempts. Profile may be incomplete.', err);
    } finally {
      this.syncing.set(false);
    }
  }

  async getIdToken(): Promise<string | null> {
    if (!this.auth?.currentUser) return null;
    return this.auth.currentUser.getIdToken();
  }

  /**
   * Checks if the user is authenticated and fully onboarded.
   * If not, redirects them automatically and returns false.
   */
  requireAuthAndOnboarding(): boolean {
    if (!this.user()) {
      this.router.navigate(['/login']);
      return false;
    }
    if (!this.user()?.hasCompletedOnboarding) {
      this.router.navigate(['/onboarding']);
      return false;
    }
    return true;
  }
}
