export interface Offering {
  specialtyId: string;
  name: string;
  icon: string;
  minutes: number;
}

export interface SpecialistCard {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string | null;
  specialties: Offering[];
}

export interface Slot {
  startsAt: string;
  available: boolean;
}

export interface SlotDay {
  date: string;
  slots: Slot[];
}

export interface Slots {
  specialistId: string;
  specialtyId: string;
  minutes: number;
  days: SlotDay[];
}

export interface PatientOption {
  id: string;
  fullName: string;
  nationalId: string;
  avatarUrl: string | null;
  insurance: string | null;
}
