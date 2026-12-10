import { Routes } from '@angular/router';

export const patientsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./patients-page/patients-page').then((m) => m.PatientsPage),
  },
  {
    path: ':id',
    loadComponent: () => import('./history-page/history-page').then((m) => m.HistoryPage),
  },
];

export const myHistoryRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./history-page/history-page').then((m) => m.HistoryPage),
  },
];
