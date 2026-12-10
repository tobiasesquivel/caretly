import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/translate-pipe';
import { StatusGlyph } from './status-glyph';

@Component({
  selector: 'app-status-pill',
  template: `<app-status-glyph [status]="status()" />{{ prefix() + status() | t }}`,
  imports: [StatusGlyph, TranslatePipe],
  host: {
    class:
      'inline-flex shrink-0 items-center gap-1.5 text-[13px] leading-none font-medium whitespace-nowrap text-ink-2',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPill {
  readonly status = input.required<string>();
  readonly kind = input<'appointment' | 'account'>('appointment');
  protected readonly prefix = computed(() =>
    this.kind() === 'account' ? 'accountStatus.' : 'status.',
  );
}
