import { effect, inject, Injector } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const injector = inject(Injector);

  // Already resolved — no need to wait
  if (!auth.loading()) {
    return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
  }

  // Wait for Firebase auth to finish initializing using a reactive effect
  return new Promise<boolean | UrlTree>((resolve) => {
    const stopWatch = effect(() => {
      if (!auth.loading()) {
        resolve(auth.isLoggedIn() ? true : router.createUrlTree(['/login']));
        // Clean up the effect after it fires
        queueMicrotask(() => stopWatch.destroy());
      }
    }, { injector });

    // Safety timeout: redirect after 5s (reduced from 10s)
    setTimeout(() => {
      stopWatch.destroy();
      resolve(router.createUrlTree(['/login']));
    }, 5000);
  });
};

/**
 * Signal to indicate if auth is still loading.
 * Components can use this to show a spinner.
 */
export { AuthService };
