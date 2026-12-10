export type Role = 'patient' | 'specialist' | 'admin';

export type AccountStatus = 'pendingVerification' | 'pendingApproval' | 'active' | 'disabled';

export interface Me {
  id: string;
  email: string;
  role: Role;
  status: AccountStatus;
  language: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl: string | null;
}
