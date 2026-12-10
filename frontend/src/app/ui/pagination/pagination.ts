import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { PagedList } from '../../core/http/paged-list';
import { I18n } from '../../core/i18n/i18n';
import { TranslatePipe } from '../../core/i18n/translate-pipe';
import { prefersReducedMotion } from '../../core/motion/reduced-motion';
import { Button } from '../button/button';
import { Icon } from '../icon/icon';

type Direction = 'previous' | 'next';

@Component({
  selector: 'app-pagination',
  template: `
    @if (visible()) {
      <nav
        class="flex items-center justify-between gap-3"
        [attr.aria-label]="'common.pagination' | t"
      >
        <p class="tabular text-[13px] text-ink-2" aria-live="polite">
          @if (list().items().length) {
            {{ 'common.pageRange' | t: range() }}
          }
        </p>
        <div class="flex gap-2">
          <button
            appButton
            variant="secondary"
            [disabled]="!list().hasPrevious()"
            [pending]="going() === 'previous'"
            [attr.aria-label]="'common.previous' | t"
            (click)="go('previous')"
          >
            <app-icon name="chevron-left" [size]="18" /><span class="max-sm:hidden">{{
              'common.previous' | t
            }}</span>
          </button>
          <button
            appButton
            variant="secondary"
            [disabled]="!list().hasNext()"
            [pending]="going() === 'next'"
            [attr.aria-label]="'common.next' | t"
            (click)="go('next')"
          >
            <span class="max-sm:hidden">{{ 'common.next' | t }}</span><app-icon
              name="chevron-right"
              [size]="18"
            />
          </button>
        </div>
      </nav>
    }
  `,
  imports: [Button, Icon, TranslatePipe],
  host: { class: 'block', '[class.hidden]': '!visible()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pagination {
  readonly #i18n = inject(I18n);
  readonly list = input.required<PagedList<{ id: string }>>();
  readonly anchor = input<HTMLElement>();

  protected readonly going = signal<Direction | null>(null);
  protected readonly visible = computed(
    () => this.list().page() > 1 || this.list().total() > this.list().items().length,
  );
  protected readonly range = computed(() => {
    const format = new Intl.NumberFormat(this.#i18n.locale());
    return {
      from: format.format(this.list().from()),
      to: format.format(this.list().to()),
      total: format.format(this.list().total()),
    };
  });

  constructor() {
    effect(() => {
      if (!this.list().loading()) {
        this.going.set(null);
      }
    });
  }

  protected go(direction: Direction): void {
    const list = this.list();
    if (list.loading()) {
      return;
    }
    this.going.set(direction);
    if (direction === 'next') {
      list.next();
    } else {
      list.previous();
    }
    const anchor = this.anchor();
    if (anchor && anchor.getBoundingClientRect().top < 0) {
      anchor.scrollIntoView({
        block: 'start',
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  }
}
