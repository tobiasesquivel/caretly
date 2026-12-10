import { Routes } from '@angular/router';
import { AuthLayout } from './auth-layout/auth-layout';

export const authRoutes: Routes = [
  {
    path: '',
    component: AuthLayout,
    children: [
      {
        path: 'ingresar',
        loadComponent: () => import('./login/login-page').then((m) => m.LoginPage),
      },
      {
        path: 'registro',
        loadComponent: () => import('./register/register-page').then((m) => m.RegisterPage),
      },
      {
        path: 'verificar',
        loadComponent: () => import('./verify/verify-page').then((m) => m.VerifyPage),
      },
      {
        path: 'recuperar',
        loadComponent: () => import('./forgot/forgot-page').then((m) => m.ForgotPage),
      },
      {
        path: 'restablecer',
        loadComponent: () => import('./reset/reset-page').then((m) => m.ResetPage),
      },
      {
        path: 'cuenta-en-revision',
        loadComponent: () => import('./pending/pending-page').then((m) => m.PendingPage),
      },
    ],
  },
];
