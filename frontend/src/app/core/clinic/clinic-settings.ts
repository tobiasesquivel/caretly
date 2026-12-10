import { OpeningDay } from './opening-day';

export interface ClinicSettings {
  name: string;
  tagline: string | null;
  logoUrl: string | null;
  brandColor: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  timeZone: string;
  defaultLanguage: string;
  openingHours: OpeningDay[];
  minAppointmentMinutes: number;
  bookingWindowDays: number;
  cancellationNoticeHours: number;
  reminderHours: number;
  allowPatientRegistration: boolean;
  allowSpecialistRegistration: boolean;
  requireEmailVerification: boolean;
  requireSpecialistApproval: boolean;
  captchaEnabled: boolean;
  demoEnabled: boolean;
  version: number;
}
