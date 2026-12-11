import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { debounced } from '../../../core/format/debounced';
import { pagedList } from '../../../core/http/paged-list';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { ChangeMark } from '../../../core/motion/change-mark';
import { Enter } from '../../../core/motion/enter';
import { Flip } from '../../../core/motion/flip';
import { MarkChanged } from '../../../core/motion/mark-changed';
import { Session } from '../../../core/session/session';
import { Button } from '../../../ui/button/button';
import { EmptyState } from '../../../ui/empty-state/empty-state';
import { Icon } from '../../../ui/icon/icon';
import { PageHeader } from '../../../ui/page-header/page-header';
import { Pagination } from '../../../ui/pagination/pagination';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { Appointment, AppointmentStatus } from '../api/appointment';
import { AppointmentsApi } from '../api/appointments-api';
import { AppointmentRow } from '../appointment-row/appointment-row';
import { AppointmentSheet } from '../appointment-sheet/appointment-sheet';
import { groupByDay } from './day-groups';

type View = 'upcoming' | 'past' | 'all';
type StatusFilter = 'all' | AppointmentStatus;

@Component({
  selector: 'app-appointments-page',
  templateUrl: './appointments-page.html',
  imports: [
    AppointmentRow,
    AppointmentSheet,
    Button,
    EmptyState,
    Enter,
    Flip,
    Icon,
    MarkChanged,
    PageHeader,
    Pagination,
    RouterLink,
    Segmented,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentsPage {
  readonly #api = inject(AppointmentsApi);
  readonly #router = inject(Router);
  readonly #clinic = inject(Clinic);
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(Session);
  readonly turno = input<string>();

  protected readonly view = signal<View>('upcoming');
  protected readonly status = signal<StatusFilter>('all');
  protected readonly search = signal('');
  readonly #query = debounced(this.search, 280);

  protected readonly list = pagedList({
    params: () => ({ view: this.view(), status: this.status(), q: this.#query().trim() }),
    load: (p, cursor) =>
      this.#api.list({
        view: p.view,
        status: p.status === 'all' ? undefined : p.status,
        q: p.q,
        cursor,
        limit: 20,
      }),
  });

  protected readonly groups = computed(() =>
    groupByDay(this.list.items(), this.#clinic.timeZone(), this.i18n.locale(), {
      today: this.i18n.t('common.today'),
      tomorrow: this.i18n.t('common.tomorrow'),
    }),
  );

  protected readonly views = computed<SegmentOption<View>[]>(() => [
    { value: 'upcoming', label: this.i18n.t('appointments.upcoming') },
    { value: 'past', label: this.i18n.t('appointments.past') },
    { value: 'all', label: this.i18n.t('appointments.all') },
  ]);
  protected readonly statuses = computed<SegmentOption<StatusFilter>[]>(() => [
    { value: 'all', label: this.i18n.t('appointments.allStatuses') },
    ...(['pending', 'accepted', 'completed', 'cancelled', 'rejected', 'noShow'] as const).map(
      (s) => ({
        value: s,
        label: this.i18n.t('status.' + s),
      }),
    ),
  ]);
  protected readonly subtitle = computed(
    () => `appointments.${this.session.role() ?? 'patient'}Subtitle`,
  );
  protected readonly filtered = computed(
    () => this.status() !== 'all' || this.#query().trim() !== '',
  );

  protected readonly selected = signal<Appointment | null>(null);
  protected readonly sheetOpen = signal(false);
  protected readonly changes = new ChangeMark(() => !this.sheetOpen());

  constructor() {
    effect(async () => {
      const id = this.turno();
      if (!id) {
        return;
      }
      try {
        this.open(await firstValueFrom(this.#api.get(id)));
      } catch {}
      void this.#router.navigate([], {
        queryParams: { turno: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    });
  }

  protected open(appointment: Appointment): void {
    this.selected.set(appointment);
    this.sheetOpen.set(true);
  }

  protected onChanged(appointment: Appointment): void {
    const before = this.list.items().find((a) => a.id === appointment.id);
    this.list.upsert(appointment);
    if (before && before.status !== appointment.status) {
      this.changes.mark(appointment.id, appointment.status);
    }
    if (this.selected()?.id === appointment.id) {
      this.selected.set(appointment);
    }
  }
}
