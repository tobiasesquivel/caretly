import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { loader } from '../../../core/http/loader';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { Specialty } from '../../../core/catalog/specialty';
import { Clinic } from '../../../core/clinic/clinic';
import { debounced } from '../../../core/format/debounced';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { Haptics } from '../../../core/haptics/haptics';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Session } from '../../../core/session/session';
import { Toaster } from '../../../core/toast/toaster';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { EmptyState } from '../../../ui/empty-state/empty-state';
import { Icon } from '../../../ui/icon/icon';
import { PageHeader } from '../../../ui/page-header/page-header';
import { Appointment, AppointmentsApi } from '../../appointments';
import { PatientOption, SpecialistCard } from '../api/booking-models';
import { BookingApi } from '../api/booking-api';

const SUMMARY_HOLD_MS = 320;

type Step = 'patient' | 'specialty' | 'specialist' | 'time' | 'confirm' | 'done';

@Component({
  selector: 'app-booking-page',
  templateUrl: './booking-page.html',
  imports: [Avatar, Button, EmptyState, Icon, LocalDatePipe, PageHeader, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingPage {
  readonly #api = inject(BookingApi);
  readonly #appointments = inject(AppointmentsApi);
  readonly #catalog = inject(CatalogApi);
  readonly #toaster = inject(Toaster);
  readonly #haptics = inject(Haptics);
  protected readonly i18n = inject(I18n);
  protected readonly clinic = inject(Clinic);
  protected readonly session = inject(Session);

  protected readonly isAdmin = computed(() => this.session.role() === 'admin');
  protected readonly steps = computed<Step[]>(() =>
    this.isAdmin()
      ? ['patient', 'specialty', 'specialist', 'time', 'confirm']
      : ['specialty', 'specialist', 'time', 'confirm'],
  );
  protected readonly step = signal<Step>(this.session.role() === 'admin' ? 'patient' : 'specialty');
  protected readonly direction = signal<'forward' | 'back'>('forward');
  protected readonly stepIndex = computed(() => this.steps().indexOf(this.step()));

  protected readonly patient = signal<PatientOption | null>(null);
  protected readonly specialty = signal<Specialty | null>(null);
  protected readonly specialist = signal<SpecialistCard | null>(null);
  protected readonly day = signal<string | null>(null);
  protected readonly time = signal<string | null>(null);
  protected readonly pending = signal(false);
  protected readonly booked = signal<Appointment | null>(null);

  protected readonly patientQuery = signal('');
  readonly #patientQuery = debounced(this.patientQuery, 250);
  protected readonly patients = loader({
    params: () => (this.isAdmin() ? this.#patientQuery() : null),
    stream: ({ params }) =>
      params === null ? of([] as PatientOption[]) : this.#api.patients(params),
  });
  protected readonly specialties = loader({ stream: () => this.#catalog.specialties() });
  protected readonly specialists = loader({
    params: () => this.specialty()?.id,
    stream: ({ params }) => this.#api.specialists(params!),
  });
  protected readonly slots = loader({
    params: () => {
      const specialist = this.specialist();
      const specialty = this.specialty();
      return specialist && specialty
        ? { specialist: specialist.id, specialty: specialty.id }
        : undefined;
    },
    stream: ({ params }) => this.#api.slots(params!.specialist, params!.specialty),
  });
  protected readonly selectedDay = computed(() => {
    const days = this.slots.value()?.days ?? [];
    return (
      days.find((d) => d.date === this.day()) ??
      days.find((d) => d.slots.some((s) => s.available)) ??
      days[0] ??
      null
    );
  });
  protected readonly chosenInDay = computed(() => {
    const time = this.time();
    return time && this.selectedDay()?.slots.some((s) => s.startsAt === time) ? time : null;
  });
  #advance: ReturnType<typeof setTimeout> | undefined;
  protected readonly minutes = computed(
    () =>
      this.specialist()?.specialties.find((s) => s.specialtyId === this.specialty()?.id)?.minutes ??
      this.slots.value()?.minutes ??
      0,
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#advance));
    const preferred = inject(ActivatedRoute).snapshot.queryParamMap.get('especialidad');
    if (preferred) {
      const select = effect(() => {
        const options = this.specialties.value();
        if (!options || (this.isAdmin() && !this.patient())) return;
        const match = options.find((s) => s.id === preferred && s.specialistCount > 0);
        if (match) {
          this.specialty.set(match);
          this.step.set('specialist');
        }
        select.destroy();
      });
    }
  }

  protected go(step: Step): void {
    clearTimeout(this.#advance);
    const from = this.steps().indexOf(this.step());
    const to = this.steps().indexOf(step);
    this.direction.set(to >= from ? 'forward' : 'back');
    this.step.set(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected back(): void {
    const index = this.stepIndex();
    if (index > 0) {
      this.go(this.steps()[index - 1]);
    }
  }

  protected choosePatient(patient: PatientOption): void {
    this.patient.set(patient);
    this.go('specialty');
  }

  protected chooseSpecialty(specialty: Specialty): void {
    if (this.specialty()?.id !== specialty.id) {
      this.specialist.set(null);
      this.time.set(null);
      this.day.set(null);
    }
    this.specialty.set(specialty);
    this.go('specialist');
  }

  protected chooseSpecialist(specialist: SpecialistCard): void {
    if (this.specialist()?.id !== specialist.id) {
      this.time.set(null);
      this.day.set(null);
    }
    this.specialist.set(specialist);
    this.go('time');
  }

  protected chooseTime(startsAt: string): void {
    this.time.set(startsAt);
    clearTimeout(this.#advance);
    this.#advance = setTimeout(() => this.go('confirm'), SUMMARY_HOLD_MS);
  }

  protected async confirm(): Promise<void> {
    const specialist = this.specialist();
    const specialty = this.specialty();
    const startsAt = this.time();
    if (!specialist || !specialty || !startsAt) {
      return;
    }
    this.pending.set(true);
    try {
      const appointment = await firstValueFrom(
        this.#appointments.book({
          specialistId: specialist.id,
          specialtyId: specialty.id,
          startsAt,
          patientId: this.patient()?.id ?? null,
        }),
      );
      this.booked.set(appointment);
      this.direction.set('forward');
      this.step.set('done');
      this.#haptics.play('booked');
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
      if (
        problem.code === 'Appointment.SlotTaken' ||
        problem.code === 'Appointment.SlotUnavailable' ||
        problem.code === 'Appointment.PatientBusy'
      ) {
        this.time.set(null);
        this.slots.reload();
        this.go('time');
      }
    } finally {
      this.pending.set(false);
    }
  }

  protected restart(): void {
    this.specialty.set(null);
    this.specialist.set(null);
    this.time.set(null);
    this.day.set(null);
    this.booked.set(null);
    this.patient.set(null);
    this.go(this.steps()[0]);
  }

  protected freeCount(slots: { available: boolean }[]): number {
    return slots.filter((s) => s.available).length;
  }
}
