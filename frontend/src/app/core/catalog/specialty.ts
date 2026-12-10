export interface Specialty {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  defaultMinutes: number;
  isActive: boolean;
  specialistCount: number;
  version: number;
}
