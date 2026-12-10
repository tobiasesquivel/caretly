import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="appear mx-auto flex max-w-sm flex-col items-center px-6 py-12 text-center">
      <span class="mb-4 grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand">
        <app-icon [name]="icon()" [size]="26" />
      </span>
      <h3 class="text-[17px] font-semibold tracking-tight">{{ heading() }}</h3>
      @if (text()) {
        <p class="mt-1.5 text-sm text-ink-2">{{ text() }}</p>
      }
      <div class="mt-5 empty:hidden"><ng-content /></div>
    </div>
  `,
  imports: [Icon],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyState {
  readonly icon = input('calendar');
  readonly heading = input.required<string>();
  readonly text = input('');
}
