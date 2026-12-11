import { isDevMode } from '@angular/core';
import { Routes } from '@angular/router';
import { guestGuard } from './core/session/guest-guard';
import { roleGuard } from './core/session/role-guard';
import { signedInGuard } from './core/session/signed-in-guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/auth').then((m) => m.WelcomePage),
  },
  ...(isDevMode()
    ? [
        {
          path: 'prototipo/logo',
          loadComponent: () =>
            import('./layout/clinic-mark/prototype/logo-prototype-page').then(
              (m) => m.LogoPrototypePage,
            ),
        },
      ]
    : []),
  {
    path: '',
    canMatch: [guestGuard],
    loadChildren: () => import('./features/auth').then((m) => m.authRoutes),
  },
  {
    path: 'app',
    canMatch: [signedInGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        loadChildren: () => import('./features/dashboard').then((m) => m.dashboardRoutes),
      },
      {
        path: 'turnos',
        loadChildren: () => import('./features/appointments').then((m) => m.appointmentsRoutes),
      },
      {
        path: 'pedir-turno',
        canMatch: [roleGuard('patient', 'admin')],
        loadChildren: () => import('./features/booking').then((m) => m.bookingRoutes),
      },
      {
        path: 'agenda',
        canMatch: [roleGuard('specialist')],
        loadChildren: () => import('./features/schedule').then((m) => m.scheduleRoutes),
      },
      {
        path: 'pacientes',
        canMatch: [roleGuard('specialist', 'admin')],
        loadChildren: () => import('./features/patients').then((m) => m.patientsRoutes),
      },
      {
        path: 'mi-historia',
        canMatch: [roleGuard('patient')],
        loadChildren: () => import('./features/patients').then((m) => m.myHistoryRoutes),
      },
      {
        path: 'usuarios',
        canMatch: [roleGuard('admin')],
        loadChildren: () => import('./features/users').then((m) => m.usersRoutes),
      },
      {
        path: 'informes',
        canMatch: [roleGuard('admin')],
        loadChildren: () => import('./features/reports').then((m) => m.reportsRoutes),
      },
      {
        path: 'configuracion',
        canMatch: [roleGuard('admin')],
        loadChildren: () => import('./features/settings').then((m) => m.settingsRoutes),
      },
      {
        path: 'perfil',
        loadChildren: () => import('./features/profile').then((m) => m.profileRoutes),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
