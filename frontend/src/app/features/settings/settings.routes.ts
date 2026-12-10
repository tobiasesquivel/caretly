import { Routes } from '@angular/router';
import { ClinicDraft } from './clinic-draft/clinic-draft';

export const settingsRoutes: Routes = [
  {
    path: '',
    data: { sections: true },
    providers: [ClinicDraft],
    loadComponent: () => import('./settings-layout/settings-layout').then((m) => m.SettingsLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'clinica' },
      {
        path: 'clinica',
        loadComponent: () =>
          import('./clinic-identity/clinic-identity').then((m) => m.ClinicIdentity),
      },
      {
        path: 'contacto',
        loadComponent: () => import('./clinic-contact/clinic-contact').then((m) => m.ClinicContact),
      },
      {
        path: 'region',
        loadComponent: () => import('./clinic-region/clinic-region').then((m) => m.ClinicRegion),
      },
      {
        path: 'horarios',
        loadComponent: () => import('./clinic-hours/clinic-hours').then((m) => m.ClinicHours),
      },
      {
        path: 'turnos',
        loadComponent: () => import('./booking-rules/booking-rules').then((m) => m.BookingRules),
      },
      {
        path: 'especialidades',
        loadComponent: () =>
          import('./specialties-panel/specialties-panel').then((m) => m.SpecialtiesPanel),
      },
      {
        path: 'obras-sociales',
        loadComponent: () =>
          import('./insurances-panel/insurances-panel').then((m) => m.InsurancesPanel),
      },
      {
        path: 'registro-clinico',
        loadComponent: () =>
          import('./record-fields-panel/record-fields-panel').then((m) => m.RecordFieldsPanel),
      },
      {
        path: 'acceso',
        loadComponent: () => import('./access-rules/access-rules').then((m) => m.AccessRules),
      },
    ],
  },
];
