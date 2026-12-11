import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { brandMarkShape } from './brand-mark-shape';

@Component({
  selector: 'app-brand-mark',
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + shape.viewBox + ' ' + shape.viewBox"
      [attr.width]="size()"
      [attr.height]="size()"
      class="block size-full"
      aria-hidden="true"
    >
      <rect
        [attr.width]="shape.viewBox"
        [attr.height]="shape.viewBox"
        [attr.rx]="shape.radius"
        class="fill-ink"
      />
      <path
        [attr.d]="shape.arc"
        fill="none"
        [attr.stroke-width]="shape.stroke"
        stroke-linecap="round"
        class="stroke-canvas"
      />
      <circle
        [attr.cx]="shape.dot.cx"
        [attr.cy]="shape.dot.cy"
        [attr.r]="shape.dot.r"
        [style.fill]="accent() ?? 'var(--brand)'"
      />
    </svg>
  `,
  host: {
    class: 'inline-block shrink-0',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandMark {
  protected readonly shape = brandMarkShape;
  readonly size = input(36);
  readonly accent = input<string | null>(null);
}
