import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  template: `
    <header class="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 sm:mb-8">
      <div class="min-w-0">
        @if (eyebrow()) {
          <p class="eyebrow mb-1">{{ eyebrow() }}</p>
        }
        <h1 class="title-large blur-in">{{ heading() }}</h1>
        @if (subheading()) {
          <p class="mt-1.5 max-w-xl text-[15px] text-ink-2">{{ subheading() }}</p>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2 empty:hidden"><ng-content /></div>
    </header>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly subheading = input('');
  readonly eyebrow = input('');
}
