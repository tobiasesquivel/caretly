import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, firstValueFrom, of } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { RelativeTimePipe } from '../../../core/format/relative-time-pipe';
import { toProblem } from '../../../core/http/api-problem';
import { Page } from '../../../core/http/page';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Flip } from '../../../core/motion/flip';
import { Session } from '../../../core/session/session';
import { Toaster } from '../../../core/toast/toaster';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { DatePoint } from '../../../ui/charts/date-point';
import { LineChart } from '../../../ui/charts/line-chart';
import { Icon } from '../../../ui/icon/icon';
import { NumberRoll } from '../../../ui/number-roll/number-roll';
import { StatusPill } from '../../../ui/status-pill/status-pill';
import { Appointment, AppointmentRow, AppointmentSheet, AppointmentsApi } from '../../appointments';

interface PendingSpecialist {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  specialties: string[];
  createdAt: string;
}

@Component({
  selector: 'app-dashboard-page',
  templateUrl: './dashboard-page.html',
  imports: [
    AppointmentRow,
    AppointmentSheet,
    Avatar,
    Button,
    Flip,
    Icon,
    LineChart,
    LocalDatePipe,
    NumberRoll,
    RelativeTimePipe,
    RouterLink,
    StatusPill,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  readonly #api = inject(AppointmentsApi);
  readonly #http = inject(HttpClient);
  readonly #toaster = inject(Toaster);
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(Session);
  protected readonly clinic = inject(Clinic);

  protected readonly summary = rxResource({ stream: () => this.#api.summary() });
  protected readonly upcoming = rxResource({
    stream: () => this.#api.list({ view: 'upcoming', limit: 12 }),
  });
  protected readonly trend = rxResource({
    params: () => this.session.role(),
    stream: ({ params }) =>
      params === 'admin'
        ? this.#http.get<DatePoint[]>('/api/v1/reports/appointments-by-day')
        : of([] as DatePoint[]),
  });
  protected readonly pendingSpecialists = rxResource({
    params: () => this.session.role(),
    stream: ({ params }) =>
      params === 'admin'
        ? this.#http.get<Page<PendingSpecialist>>('/api/v1/users', {
            params: { role: 'specialist', status: 'pendingApproval', limit: 5 },
          })
        : EMPTY,
  });
  protected readonly approved = signal<Set<string>>(new Set());
  protected readonly visiblePending = computed(() =>
    (this.pendingSpecialists.value()?.items ?? []).filter((p) => !this.approved().has(p.id)),
  );

  protected readonly greeting = computed(() => {
    const hour = Number(
      new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hourCycle: 'h23',
        timeZone: this.clinic.timeZone(),
      }).format(new Date()),
    );
    const key = hour < 12 ? 'morning' : hour < 20 ? 'afternoon' : 'evening';
    return this.i18n.t(`dashboard.${key}`, { name: this.session.me()?.firstName ?? '' });
  });
  protected readonly attentionKey = computed(() => {
    const role = this.session.role();
    return role === 'patient'
      ? 'dashboard.attentionPatient'
      : role === 'specialist'
        ? 'dashboard.attentionSpecialist'
        : 'dashboard.attentionAdmin';
  });
  protected readonly trendTotal = computed(() =>
    (this.trend.value() ?? []).reduce((sum, p) => sum + p.value, 0),
  );
  protected readonly tiles = computed(() => {
    const counts = this.summary.value()?.counts;
    return [
      {
        key: 'pending',
        icon: 'clock',
        tone: 'bg-warning-soft text-warning',
        value: counts?.pending ?? 0,
      },
      {
        key: 'accepted',
        icon: 'check-circle',
        tone: 'bg-brand-soft text-brand',
        value: counts?.accepted ?? 0,
      },
      {
        key: 'completed',
        icon: 'clipboard',
        tone: 'bg-success-soft text-success',
        value: counts?.completed ?? 0,
      },
      {
        key: 'cancelled',
        icon: 'x-circle',
        tone: 'bg-sunken text-ink-2',
        value: (counts?.cancelled ?? 0) + (counts?.rejected ?? 0),
      },
    ];
  });

  protected readonly selected = signal<Appointment | null>(null);
  protected readonly sheetOpen = signal(false);
  readonly #patched = signal<Map<string, Appointment>>(new Map());
  protected readonly upcomingItems = computed(() =>
    (this.upcoming.value()?.items ?? [])
      .filter((a) => a.status === 'pending' || a.status === 'accepted')
      .slice(0, 6)
      .map((a) => this.#patched().get(a.id) ?? a),
  );

  protected open(appointment: Appointment): void {
    this.selected.set(appointment);
    this.sheetOpen.set(true);
  }

  protected onChanged(appointment: Appointment): void {
    this.#patched.update((map) => new Map(map).set(appointment.id, appointment));
    this.selected.set(appointment);
    this.summary.reload();
  }

  protected async approve(person: PendingSpecialist): Promise<void> {
    this.approved.update((set) => new Set(set).add(person.id));
    try {
      await firstValueFrom(
        this.#http.put(`/api/v1/users/${person.id}/status`, { status: 'active' }),
      );
      this.#toaster.success(this.i18n.t('users.approved', { name: person.fullName }));
    } catch (error) {
      this.approved.update((set) => {
        const next = new Set(set);
        next.delete(person.id);
        return next;
      });
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
    }
  }
}
