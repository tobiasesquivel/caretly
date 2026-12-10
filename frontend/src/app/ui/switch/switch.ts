import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-switch',
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="checked()"
      [attr.aria-label]="label() || null"
      [disabled]="disabled()"
      (click)="checked.set(!checked())"
      class="relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300 disabled:opacity-50"
      [class.bg-success]="checked()"
      [class.bg-line-strong]="!checked()"
    >
      <span
        class="absolute top-[2px] left-[2px] size-[26px] rounded-full bg-white shadow-[0_2px_4px_rgb(0_0_0/0.18),0_0_1px_rgb(0_0_0/0.2)]"
        [style.transform]="checked() ? 'translateX(20px)' : 'translateX(0)'"
        style="transition: transform var(--duration-snappy) var(--ease-spring-bouncy)"
      ></span>
    </button>
  `,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Switch {
  readonly checked = model(false);
  readonly disabled = input(false);
  readonly label = input('');
}
