import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Role } from '../../../core/session/me';
import { Avatar } from '../../../ui/avatar/avatar';
import { Icon } from '../../../ui/icon/icon';
import { StatusPill } from '../../../ui/status-pill/status-pill';
import { Appointment } from '../api/appointment';

@Component({
  selector: 'app-appointment-row',
  template: `
    <button
      type="button"
      (click)="open.emit(appointment())"
      class="row-link flex w-full items-center gap-3.5 p-3 text-left sm:gap-4 sm:p-3.5"
    >
      <span
        class="flex w-14 shrink-0 flex-col items-center rounded-[14px] bg-sunken py-1.5 sm:w-16"
      >
        <span class="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">{{
          appointment().startsAt | localDate: 'weekday'
        }}</span>
        <span class="tabular text-[17px] leading-tight font-semibold">{{
          appointment().startsAt | localDate: 'clock'
        }}</span>
        @if (appointment().startsAt | localDate: 'dayPeriod'; as period) {
          <span class="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">{{
            period
          }}</span>
        }
      </span>
      <span class="min-w-0 flex-1">
        <span class="flex items-center gap-1.5 text-[15px] font-semibold tracking-tight">
          <app-icon [name]="appointment().specialty.icon" [size]="16" class="text-brand" />
          <span class="truncate">{{ appointment().specialty.name }}</span>
        </span>
        <span class="mt-0.5 flex min-w-0 items-center gap-2 text-[13.5px] text-ink-2">
          <app-avatar [src]="other().avatarUrl" [name]="other().fullName" [size]="20" />
          <span class="truncate">{{ otherLabel() }}</span>
        </span>
        <span class="mt-2 flex items-center gap-2 sm:hidden">
          <app-status-pill [status]="appointment().status" />
          @if (badge(); as b) {
            <span class="truncate text-[12px] font-medium text-brand">{{ b | t }}</span>
          }
        </span>
      </span>
      <span class="flex shrink-0 flex-col items-end gap-1.5 max-sm:hidden">
        <app-status-pill [status]="appointment().status" />
        @if (badge(); as b) {
          <span class="text-[12px] font-medium text-brand">{{ b | t }}</span>
        }
      </span>
      <app-icon name="chevron-right" [size]="18" class="shrink-0 text-ink-3" />
    </button>
  `,
  imports: [Avatar, Icon, LocalDatePipe, StatusPill, TranslatePipe],
  host: { class: 'block rounded-[14px]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentRow {
  readonly appointment = input.required<Appointment>();
  readonly viewer = input.required<Role>();
  readonly open = output<Appointment>();

  protected readonly other = computed(() =>
    this.viewer() === 'patient' ? this.appointment().specialist : this.appointment().patient,
  );
  protected readonly otherLabel = computed(() => {
    const a = this.appointment();
    return this.viewer() === 'admin'
      ? `${a.patient.fullName} · ${a.specialist.fullName}`
      : this.other().fullName;
  });
  protected readonly badge = computed(() => {
    const actions = this.appointment().allowedActions;
    if (actions.includes('complete')) return 'appointments.complete';
    if (actions.includes('accept')) return 'appointments.accept';
    if (actions.includes('checkIn')) return 'appointments.checkIn';
    if (actions.includes('survey')) return 'appointments.rate';
    return null;
  });
}
