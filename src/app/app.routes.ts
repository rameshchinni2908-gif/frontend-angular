import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
    {
        path: '',
        loadComponent: () => import('./features/login-page.component').then((m) => m.LoginPageComponent)
    },
    {
        path: 'forgot-password',
        loadComponent: () => import('./features/forgot-password-page.component').then((m) => m.ForgotPasswordPageComponent)
    },
    {
        path: 'reset-password',
        loadComponent: () => import('./features/reset-password-page.component').then((m) => m.ResetPasswordPageComponent)
    },
    {
        path: 'dashboard',
        canActivate: [authGuard],
        loadComponent: () => import('./features/dashboard-page.component').then((m) => m.DashboardPageComponent)
    },
    {
        path: 'reports',
        canActivate: [authGuard],
        loadComponent: () => import('./features/reports-page.component').then((m) => m.ReportsPageComponent)
    },
    {
        path: 'change-password',
        canActivate: [authGuard],
        loadComponent: () => import('./features/change-password-page.component').then((m) => m.ChangePasswordPageComponent)
    },
    { path: '**', redirectTo: '' }
];
