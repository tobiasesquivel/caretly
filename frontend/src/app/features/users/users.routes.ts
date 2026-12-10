import { Routes } from '@angular/router';

export const usersRoutes: Routes = [
  { path: '', loadComponent: () => import('./users-page/users-page').then((m) => m.UsersPage) },
];
