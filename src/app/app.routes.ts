import {Routes} from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { onboardingGuard, onboardingCompleteGuard } from './guards/onboarding.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./components/login/login').then(m => m.LoginComponent)
  },
  {
    path: 'onboarding',
    canActivate: [authGuard, onboardingCompleteGuard],
    loadComponent: () => import('./components/onboarding/onboarding').then(m => m.OnboardingComponent)
  },
  {
    path: '',
    loadComponent: () => import('./components/dashboard/dashboard').then(m => m.DashboardComponent)
  },
  {
    path: 'map',
    loadComponent: () => import('./components/map-view/map-view').then(m => m.MapViewComponent)
  },
  {
    path: 'request',
    canActivate: [authGuard, onboardingGuard],
    loadComponent: () => import('./components/request-form/request-form').then(m => m.RequestFormComponent)
  },
  {
    path: 'my-favors',
    canActivate: [authGuard, onboardingGuard],
    loadComponent: () => import('./components/my-favors/my-favors').then(m => m.MyFavorsComponent)
  },
  {
    path: 'profile',
    canActivate: [authGuard, onboardingGuard],
    loadComponent: () => import('./components/profile/profile').then(m => m.ProfileComponent)
  },
  {
    path: 'pro/:id',
    canActivate: [authGuard, onboardingGuard],
    loadComponent: () => import('./components/pro-profile/pro-profile').then(m => m.ProProfileComponent)
  },
  {
    path: 'favor/:id',
    loadComponent: () => import('./components/favor-detail/favor-detail').then(m => m.FavorDetailComponent)
  },
  {
    path: 'user/:id',
    loadComponent: () => import('./components/user-profile/user-profile').then(m => m.UserProfileComponent)
  },
  {
    path: 'stats',
    canActivate: [authGuard, onboardingGuard],
    loadComponent: () => import('./components/stats/stats').then(m => m.StatsComponent)
  },
  {
    path: 'settings',
    canActivate: [authGuard, onboardingGuard],
    loadComponent: () => import('./components/settings/settings').then(m => m.SettingsComponent)
  },
  {
    path: 'privacy',
    loadComponent: () => import('./components/privacy-policy/privacy-policy').then(m => m.PrivacyPolicyComponent)
  },
  {
    path: 'terms',
    loadComponent: () => import('./components/terms/terms').then(m => m.TermsComponent)
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () => import('./components/admin/admin').then(m => m.AdminComponent)
  }
];
