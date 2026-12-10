import { Role } from '../../core/session/me';
import { NavItem } from './nav-item';

const home: NavItem = {
  path: '/app',
  label: 'nav.home',
  tab: 'nav.tabs.home',
  icon: 'home',
  exact: true,
};
const appointments: NavItem = {
  path: '/app/turnos',
  label: 'nav.appointments',
  tab: 'nav.tabs.appointments',
  icon: 'calendar',
};
const profile: NavItem = {
  path: '/app/perfil',
  label: 'nav.profile',
  tab: 'nav.tabs.profile',
  icon: 'user',
};

export const NAV_ITEMS: Record<Role, NavItem[]> = {
  patient: [
    home,
    appointments,
    { path: '/app/pedir-turno', label: 'nav.book', tab: 'nav.tabs.book', icon: 'calendar-plus' },
    { path: '/app/mi-historia', label: 'nav.history', tab: 'nav.tabs.history', icon: 'clipboard' },
    profile,
  ],
  specialist: [
    home,
    appointments,
    { path: '/app/agenda', label: 'nav.schedule', tab: 'nav.tabs.schedule', icon: 'clock' },
    { path: '/app/pacientes', label: 'nav.patients', tab: 'nav.tabs.patients', icon: 'users' },
    profile,
  ],
  admin: [
    home,
    appointments,
    { path: '/app/usuarios', label: 'nav.users', tab: 'nav.tabs.users', icon: 'users' },
    { path: '/app/informes', label: 'nav.reports', tab: 'nav.tabs.reports', icon: 'chart' },
    {
      path: '/app/configuracion',
      label: 'nav.settings',
      tab: 'nav.tabs.settings',
      icon: 'settings',
    },
  ],
};
