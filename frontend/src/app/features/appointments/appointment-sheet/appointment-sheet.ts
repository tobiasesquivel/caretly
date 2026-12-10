import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Session } from '../../../core/session/session';
import { Toaster } from '../../../core/toast/toaster';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { Sheet } from '../../../ui/sheet/sheet';
import { Stars } from '../../../ui/stars/stars';
import { StatusPill } from '../../../ui/status-pill/status-pill';
import { Appointment, AppointmentStatus, CompleteBody, Survey } from '../api/appointment';
import { AppointmentsApi } from '../api/appointments-api';
import { CompleteForm } from '../forms/complete-form';
import { RatingForm } from '../forms/rating-form';
import { ReasonForm } from '../forms/reason-form';
import { SurveyForm } from '../forms/survey-form';

type Mode = 'detail' | 'reject' | 'cancel' | 'complete' | 'rate' | 'survey';

@Component({
  selector: 'app-appointment-sheet',
  templateUrl: './appointment-sheet.html',
  imports: [
    Avatar,
    Button,
    CompleteForm,
    Icon,
    LocalDatePipe,
    RatingForm,
    ReasonForm,
    Sheet,
    Stars,
    StatusPill,
    SurveyForm,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentSheet {
  readonly #api = inject(AppointmentsApi);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  protected readonly clinic = inject(Clinic);
  protected readonly session = inject(Session);

  readonly appointment = input<Appointment | null>(null);
  readonly open = model(false);
  readonly changed = output<Appointment>();

  protected readonly mode = signal<Mode>('detail');
  protected readonly pending = signal(false);
  protected readonly durationMinutes = computed(() => {
    const a = this.appointment();
    return a
      ? Math.round((new Date(a.endsAt).getTime() - new Date(a.startsAt).getTime()) / 60000)
      : 0;
  });
  protected readonly heading = computed(() => {
    const titles: Record<Mode, string> = {
      detail: this.appointment()?.specialty.name ?? '',
      reject: this.#i18n.t('appointments.rejectTitle'),
      cancel: this.#i18n.t('appointments.cancelTitle'),
      complete: this.#i18n.t('appointments.completeTitle'),
      rate: this.#i18n.t('appointments.rate'),
      survey: this.#i18n.t('appointments.surveyTitle'),
    };
    return titles[this.mode()];
  });
  protected readonly can = computed(() => new Set(this.appointment()?.allowedActions ?? []));
  protected readonly cancelNotice = computed(() =>
    this.session.role() === 'patient'
      ? this.#i18n.t('appointments.cancelNotice', {
          hours: this.clinic.settings()?.cancellationNoticeHours ?? 24,
        })
      : '',
  );

  constructor() {
    effect(() => {
      this.appointment()?.id;
      if (this.open()) {
        return;
      }
      this.mode.set('detail');
    });
  }

  protected async accept(): Promise<void> {
    const a = this.appointment();
    if (a) {
      await this.#optimistic(a, 'accepted', () => this.#api.accept(a), 'appointments.accepted');
    }
  }

  protected async confirmAttendance(): Promise<void> {
    const a = this.appointment();
    if (a) {
      await this.#optimistic(
        a,
        a.status,
        () => this.#api.confirm(a),
        'appointments.attendanceConfirmed',
        {
          confirmedAt: new Date().toISOString(),
        },
      );
    }
  }

  protected async checkIn(): Promise<void> {
    const a = this.appointment();
    if (a) {
      await this.#optimistic(a, a.status, () => this.#api.checkIn(a), 'appointments.checkedIn', {
        arrivedAt: new Date().toISOString(),
      });
    }
  }

  protected async markNoShow(): Promise<void> {
    const a = this.appointment();
    if (a) {
      await this.#optimistic(a, 'noShow', () => this.#api.noShow(a), 'appointments.markedNoShow');
    }
  }

  protected async reject(reason: string): Promise<void> {
    const a = this.appointment();
    if (a) {
      this.open.set(false);
      await this.#optimistic(
        a,
        'rejected',
        () => this.#api.reject(a, reason),
        'appointments.rejected',
        {
          rejection: { reason, at: new Date().toISOString() },
        },
      );
    }
  }

  protected async cancel(reason: string): Promise<void> {
    const a = this.appointment();
    const role = this.session.role();
    if (a && role) {
      this.open.set(false);
      await this.#optimistic(
        a,
        'cancelled',
        () => this.#api.cancel(a, reason),
        'appointments.cancelled',
        {
          cancellation: { reason, by: role, at: new Date().toISOString() },
        },
      );
    }
  }

  protected async complete(body: Omit<CompleteBody, 'version'>): Promise<void> {
    const a = this.appointment();
    if (a) {
      await this.#confirmed(() => this.#api.complete(a, body), 'appointments.completed');
    }
  }

  protected async rate(value: { stars: number; comment: string | null }): Promise<void> {
    const a = this.appointment();
    if (a) {
      await this.#confirmed(
        () => this.#api.rate(a, value.stars, value.comment),
        'appointments.rated',
      );
    }
  }

  protected async survey(value: Omit<Survey, 'at'>): Promise<void> {
    const a = this.appointment();
    if (a) {
      await this.#confirmed(() => this.#api.survey(a, value), 'appointments.surveyed');
    }
  }

  protected cancelledBy(a: Appointment): string {
    return this.#i18n.t('appointments.cancellation', {
      by: this.#i18n.t('roles.' + (a.cancellation?.by ?? 'admin')).toLowerCase(),
    });
  }

  async #optimistic(
    original: Appointment,
    status: AppointmentStatus,
    call: () => ReturnType<AppointmentsApi['accept']>,
    message: string,
    patch: Partial<Appointment> = {},
  ): Promise<void> {
    this.changed.emit({ ...original, ...patch, status, allowedActions: [] });
    try {
      const updated = await firstValueFrom(call());
      this.changed.emit(updated);
      this.#toaster.success(this.#i18n.t(message));
    } catch (error) {
      this.changed.emit(original);
      const problem = toProblem(error);
      this.#toaster.error(this.#i18n.error(problem.code, problem.title));
    }
  }

  async #confirmed(
    call: () => ReturnType<AppointmentsApi['accept']>,
    message: string,
  ): Promise<void> {
    this.pending.set(true);
    try {
      const updated = await firstValueFrom(call());
      this.changed.emit(updated);
      this.mode.set('detail');
      this.#toaster.success(this.#i18n.t(message));
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.#i18n.error(problem.code, problem.title));
    } finally {
      this.pending.set(false);
    }
  }
}
