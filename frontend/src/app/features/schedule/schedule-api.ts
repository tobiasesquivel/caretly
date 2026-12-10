import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';

export interface ScheduleWindow {
  id?: string;
  day: number;
  starts: string;
  ends: string;
  specialtyId: string;
}

export interface TimeOff {
  id?: string;
  from: string;
  to: string;
  note: string | null;
}

export interface Schedule {
  windows: ScheduleWindow[];
  timeOff: TimeOff[];
  version: number;
}

@Service()
export class ScheduleApi {
  readonly #http = inject(HttpClient);

  mine() {
    return this.#http.get<Schedule>('/api/v1/schedules/me');
  }

  save(schedule: Schedule) {
    return this.#http.put<Schedule>('/api/v1/schedules/me', schedule);
  }
}
