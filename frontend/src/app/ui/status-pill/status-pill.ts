import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/translate-pipe';

const tones: Record<string, string> = {
  pending: 'bg-warning-soft text-warning',
  accepted: 'bg-brand-soft text-brand-strong',
  completed: 'bg-success-soft text-success',
  cancelled: 'bg-sunken text-ink-2',
  rejected: 'bg-danger-soft text-danger',
  noShow: 'bg-danger-soft text-danger',
  active: 'bg-success-soft text-success',
  disabled: 'bg-sunken text-ink-2',
  pendingApproval: 'bg-warning-soft text-warning',
  pendingVerification: 'bg-sky-soft text-sky',
};

@Component({
  selector: 'app-status-pill',
  template: `<span class="size-1.5 rounded-full bg-current"></span>{{ prefix() + status() | t }}`,
  imports: [TranslatePipe],
  host: {
    '[class]': 'classes()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPill {
  readonly status = input.required<string>();
  readonly kind = input<'appointment' | 'account'>('appointment');
  protected readonly prefix = computed(() =>
    this.kind() === 'account' ? 'accountStatus.' : 'status.',
  );
  protected readonly classes = computed(
    () =>
      `inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors duration-300 ${tones[this.status()] ?? tones['cancelled']}`,
  );
}
