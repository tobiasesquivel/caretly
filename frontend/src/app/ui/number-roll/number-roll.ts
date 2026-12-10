import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-number-roll',
  template: `
    <span class="sr-only">{{ text() }}</span>
    <span aria-hidden="true" class="tabular inline-flex overflow-hidden">
      @for (char of chars(); track $index) {
        @if (char.digit === null) {
          <span class="inline-block h-[1.15em] leading-[1.15]">{{ char.value }}</span>
        } @else {
          <span class="relative inline-block h-[1.15em] w-[0.62em] overflow-hidden leading-[1.15]">
            <span
              class="absolute inset-x-0 top-0 flex flex-col items-center"
              [style.transform]="'translateY(' + -char.digit * 10 + '%)'"
              style="transition: transform var(--duration-smooth) var(--ease-spring-smooth)"
            >
              @for (n of digits; track n) {
                <span class="block h-[1.15em]">{{ n }}</span>
              }
            </span>
          </span>
        }
      }
    </span>
  `,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberRoll {
  readonly value = input.required<number>();
  readonly decimals = input(0);
  readonly locale = input('es-AR');
  protected readonly digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  protected readonly text = computed(() =>
    this.value().toLocaleString(this.locale(), {
      minimumFractionDigits: this.decimals(),
      maximumFractionDigits: this.decimals(),
    }),
  );
  protected readonly chars = computed(() =>
    [...this.text()].map((value) => ({ value, digit: /\d/.test(value) ? Number(value) : null })),
  );
}
