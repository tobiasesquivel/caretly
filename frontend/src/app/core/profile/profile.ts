import { AccountStatus, Role } from '../session/me';

export interface ProfileOffering {
  specialtyId: string;
  name: string;
  icon: string;
  minutes: number;
}

export interface Profile {
  id: string;
  role: Role;
  status: AccountStatus;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  nationalId: string;
  birthDate: string;
  age: number;
  phone: string | null;
  avatarUrl: string | null;
  secondImageUrl: string | null;
  insurance: { id: string; name: string } | null;
  insuranceNumber: string | null;
  bio: string | null;
  specialties: ProfileOffering[];
  createdAt: string;
  lastLoginAt: string | null;
  version: number;
}
