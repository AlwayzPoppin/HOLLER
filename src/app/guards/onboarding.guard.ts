import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const onboardingGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Wait for Firebase initialization and backend sync
  return toObservable(auth.isReady).pipe(
    filter(ready => ready),
    take(1),
    map(() => {
      const user = auth.user();
      console.log('[OnboardingGuard] user:', user?.uid, 'hasCompletedOnboarding:', user?.hasCompletedOnboarding);
      if (!user) return true; // Let authGuard handle this

      // If onboarding is not complete, redirect to onboarding page
      if (user.hasCompletedOnboarding !== true) {
        console.log('[OnboardingGuard] REDIRECTING to /onboarding');
        return router.createUrlTree(['/onboarding']);
      }
      return true;
    })
  );
};

/**
 * A reverse guard for the onboarding page itself.
 * If onboarding IS complete, don't let them go back to it.
 */
export const onboardingCompleteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return toObservable(auth.isReady).pipe(
    filter(ready => ready),
    take(1),
    map(() => {
      const user = auth.user();
      if (user && user.hasCompletedOnboarding === true) {
        return router.createUrlTree(['/']);
      }
      return true;
    })
  );
};
