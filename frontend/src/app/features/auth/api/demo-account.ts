import { Role } from '../../../core/session/me';

export interface DemoAccount {
  email: string;
  password: string;
  role: Role;
  fullName: string;
  avatarUrl: string | null;
}
