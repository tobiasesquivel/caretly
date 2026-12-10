import { Routes } from '@angular/router';

export const scheduleRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./schedule-page/schedule-page').then((m) => m.SchedulePage),
  },
];
