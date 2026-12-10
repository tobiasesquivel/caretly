import { Routes } from '@angular/router';
import { ScheduleDraft } from './schedule-draft/schedule-draft';

export const scheduleRoutes: Routes = [
  {
    path: '',
    data: { sections: true },
    providers: [ScheduleDraft],
    loadComponent: () => import('./schedule-layout/schedule-layout').then((m) => m.ScheduleLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'semana' },
      {
        path: 'semana',
        loadComponent: () =>
          import('./weekly-schedule/weekly-schedule').then((m) => m.WeeklySchedule),
      },
      {
        path: 'ausencias',
        loadComponent: () => import('./time-off-panel/time-off-panel').then((m) => m.TimeOffPanel),
      },
      {
        path: 'duracion',
        loadComponent: () =>
          import('./offerings-panel/offerings-panel').then((m) => m.OfferingsPanel),
      },
    ],
  },
];
