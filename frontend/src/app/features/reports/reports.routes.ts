import { Routes } from '@angular/router';
import { ReportRange } from './report-range/report-range';

export const reportsRoutes: Routes = [
  {
    path: '',
    data: { sections: true },
    providers: [ReportRange],
    loadComponent: () => import('./reports-layout/reports-layout').then((m) => m.ReportsLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'resumen' },
      {
        path: 'resumen',
        loadComponent: () =>
          import('./reports-overview/reports-overview').then((m) => m.ReportsOverview),
      },
      {
        path: 'turnos',
        loadComponent: () =>
          import('./appointments-report/appointments-report').then((m) => m.AppointmentsReport),
      },
      {
        path: 'profesionales',
        loadComponent: () =>
          import('./specialists-report/specialists-report').then((m) => m.SpecialistsReport),
      },
      {
        path: 'pacientes',
        loadComponent: () =>
          import('./patients-report/patients-report').then((m) => m.PatientsReport),
      },
      {
        path: 'encuestas',
        loadComponent: () => import('./survey-report/survey-report').then((m) => m.SurveyReport),
      },
      {
        path: 'ingresos',
        loadComponent: () => import('./logins-report/logins-report').then((m) => m.LoginsReport),
      },
    ],
  },
];
