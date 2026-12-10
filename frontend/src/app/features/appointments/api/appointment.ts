export type AppointmentStatus =
  'pending' | 'accepted' | 'completed' | 'cancelled' | 'rejected' | 'noShow';

export type AppointmentAction =
  | 'accept'
  | 'reject'
  | 'cancel'
  | 'complete'
  | 'rate'
  | 'survey'
  | 'viewReview'
  | 'confirm'
  | 'checkIn'
  | 'noShow';

export type RecordFieldKind = 'text' | 'number' | 'range' | 'boolean';

export type Punctuality = 'early' | 'onTime' | 'late';

export interface PersonRef {
  id: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface SpecialtyRef {
  id: string;
  name: string;
  icon: string;
}

export interface RecordExtra {
  key: string;
  value: string;
}

export interface RecordFieldValue {
  fieldId: string;
  label: string;
  kind: RecordFieldKind;
  unit: string | null;
  value: string | number | boolean | null;
}

export interface ClinicalRecord {
  heightCm: number;
  weightKg: number;
  temperatureC: number;
  bloodPressure: string;
  extras: RecordExtra[];
  fields: RecordFieldValue[];
}

export interface Survey {
  overall: number;
  punctuality: Punctuality;
  highlights: string[];
  recommendScore: number;
  comment: string | null;
  at?: string;
}

export interface Appointment {
  id: string;
  status: AppointmentStatus;
  startsAt: string;
  endsAt: string;
  specialty: SpecialtyRef;
  specialist: PersonRef;
  patient: PersonRef;
  cancellation: { reason: string; by: 'patient' | 'specialist' | 'admin'; at: string } | null;
  rejection: { reason: string; at: string } | null;
  review: string | null;
  record: ClinicalRecord | null;
  rating: { stars: number; comment: string | null; at: string } | null;
  survey: Survey | null;
  confirmedAt: string | null;
  arrivedAt: string | null;
  createdAt: string;
  version: number;
  allowedActions: AppointmentAction[];
}

export interface AppointmentSummary {
  counts: Record<AppointmentStatus, number>;
  next: Appointment | null;
  needsAttention: number;
}

export interface RecordField {
  id: string;
  label: string;
  kind: RecordFieldKind;
  min: number | null;
  max: number | null;
  unit: string | null;
  isActive: boolean;
  order: number;
  version: number;
}

export interface AppointmentsQuery {
  view?: 'upcoming' | 'past' | 'all';
  status?: string;
  specialtyId?: string;
  specialistId?: string;
  patientId?: string;
  q?: string;
  cursor?: string | null;
  limit?: number;
}

export interface CompleteBody {
  review: string;
  record: {
    heightCm: number;
    weightKg: number;
    temperatureC: number;
    bloodPressure: string;
    extras: RecordExtra[];
    fields: { fieldId: string; value: string | number | boolean | null }[];
  };
  version: number;
}
