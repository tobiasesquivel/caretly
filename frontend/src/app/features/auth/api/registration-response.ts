import { AccountStatus, Me } from '../../../core/session/me';

export interface RegistrationResponse {
  status: AccountStatus;
  email: string;
  me: Me | null;
}
