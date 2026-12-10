import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Spinner } from '../spinner/spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'tinted';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-brand-ink shadow-[0_1px_2px_rgb(15_23_42/0.12)] hover:bg-brand-hover',
  secondary: 'bg-sunken text-ink hover:bg-[color-mix(in_oklab,var(--sunken)_80%,var(--ink)_6%)]',
  tinted:
    'bg-brand-soft text-brand-strong hover:bg-[color-mix(in_oklab,var(--brand)_16%,transparent)]',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  danger: 'bg-danger-soft text-danger hover:bg-[color-mix(in_oklab,var(--danger)_18%,transparent)]',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 rounded-[10px] px-3 text-[13px]',
  md: 'h-11 gap-2 rounded-control px-4 text-[15px]',
  lg: 'h-12 gap-2 rounded-[14px] px-5 text-base',
};

@Component({
  selector: 'button[appButton], a[appButton]',
  template: `
    <span class="contents" [class.invisible]="pending()"><ng-content /></span>
    @if (pending()) {
      <span class="absolute inset-0 grid place-items-center"><app-spinner [size]="18" /></span>
    }
  `,
  imports: [Spinner],
  host: {
    '[class]': 'classes()',
    '[attr.aria-busy]': 'pending() || null',
    '[attr.disabled]': 'disabledAttr()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly pending = input(false);
  readonly disabled = input(false);
  readonly block = input(false);

  protected readonly disabledAttr = computed(() => (this.disabled() || this.pending() ? '' : null));
  protected readonly classes = computed(
    () =>
      `pressable relative inline-flex select-none items-center justify-center font-medium whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 ${variants[this.variant()]} ${sizes[this.size()]} ${this.block() ? 'w-full' : ''}`,
  );
}
