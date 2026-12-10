import { Routes } from '@angular/router';
import { roleGuard } from '../../core/session/role-guard';
import { ProfileStore } from './profile-store/profile-store';

export const profileRoutes: Routes = [
  {
    path: '',
    data: { sections: true },
    providers: [ProfileStore],
    loadComponent: () => import('./profile-layout/profile-layout').then((m) => m.ProfileLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'datos' },
      {
        path: 'datos',
        loadComponent: () =>
          import('./profile-details/profile-details').then((m) => m.ProfileDetails),
      },
      {
        path: 'especialidades',
        canMatch: [roleGuard('specialist')],
        loadComponent: () =>
          import('./profile-specialties/profile-specialties').then((m) => m.ProfileSpecialties),
      },
      {
        path: 'seguridad',
        loadComponent: () =>
          import('./profile-security/profile-security').then((m) => m.ProfileSecurity),
      },
      {
        path: 'preferencias',
        loadComponent: () =>
          import('./profile-preferences/profile-preferences').then((m) => m.ProfilePreferences),
      },
    ],
  },
];
