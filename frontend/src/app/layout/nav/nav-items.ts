import { Role } from '../../core/session/me';
import { NavItem } from './nav-item';

const home: NavItem = { path: '/app', label: 'nav.home', icon: 'home', exact: true };
const appointments: NavItem = { path: '/app/turnos', label: 'nav.appointments', icon: 'calendar' };
const profile: NavItem = { path: '/app/perfil', label: 'nav.profile', icon: 'user' };

export const NAV_ITEMS: Record<Role, NavItem[]> = {
  patient: [
    home,
    appointments,
    { path: '/app/pedir-turno', label: 'nav.book', icon: 'calendar-plus' },
    { path: '/app/mi-historia', label: 'nav.history', icon: 'clipboard' },
    profile,
  ],
  specialist: [
    home,
    appointments,
    { path: '/app/agenda', label: 'nav.schedule', icon: 'clock' },
    { path: '/app/pacientes', label: 'nav.patients', icon: 'users' },
    profile,
  ],
  admin: [
    home,
    appointments,
    { path: '/app/usuarios', label: 'nav.users', icon: 'users' },
    { path: '/app/informes', label: 'nav.reports', icon: 'chart' },
    { path: '/app/configuracion', label: 'nav.settings', icon: 'settings' },
  ],
};
