import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-stars',
  template: `
    <div
      class="inline-flex items-center"
      [class.gap-1]="size() > 18"
      role="radiogroup"
      [attr.aria-label]="label() || null"
      (pointerleave)="hover.set(0)"
    >
      @for (star of [1, 2, 3, 4, 5]; track star) {
        @if (readonly()) {
          <app-icon
            name="star"
            [size]="size()"
            [class]="star <= value() ? 'text-[#F5A524] [&_svg]:fill-current' : 'text-line-strong'"
          />
        } @else {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="star === value()"
            [attr.aria-label]="star + ' / 5'"
            (click)="value.set(star)"
            (pointerenter)="hover.set(star)"
            class="grid place-items-center rounded-md p-0.5 transition-transform active:scale-90"
            style="transition-timing-function: var(--ease-spring-bouncy); transition-duration: var(--duration-bouncy)"
            [style.transform]="star <= (hover() || value()) ? 'scale(1.08)' : 'scale(1)'"
          >
            <app-icon
              name="star"
              [size]="size()"
              [class]="
                star <= (hover() || value())
                  ? 'text-[#F5A524] transition-colors [&_svg]:fill-current'
                  : 'text-line-strong transition-colors'
              "
            />
          </button>
        }
      }
    </div>
  `,
  imports: [Icon],
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stars {
  readonly value = model(0);
  readonly readonly = input(false);
  readonly size = input(28);
  readonly label = input('');
  protected readonly hover = signal(0);
}
