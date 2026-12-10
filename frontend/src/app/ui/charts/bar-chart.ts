import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ChartPoint } from './chart-point';
import { PALETTE } from './palette';
import { observeWidth } from './observe-width';

const ROW = 46;

@Component({
  selector: 'app-bar-chart',
  template: `
    <svg
      #svg
      [attr.width]="width()"
      [attr.height]="height()"
      [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
      role="img"
      [attr.aria-label]="label()"
      class="block max-w-full overflow-visible"
    >
      @for (row of rows(); track row.label; let i = $index) {
        <g [attr.transform]="'translate(0,' + i * ${ROW} + ')'">
          <text x="0" y="14" class="fill-ink-2 text-[13px]" font-family="inherit">
            {{ row.label }}
          </text>
          <text
            [attr.x]="width()"
            y="14"
            text-anchor="end"
            class="tabular fill-ink text-[13px] font-semibold"
            font-family="inherit"
          >
            {{ row.display }}
          </text>
          <rect x="0" y="22" [attr.width]="width()" height="10" rx="5" class="fill-sunken" />
          <rect
            x="0"
            y="22"
            [attr.width]="row.width"
            height="10"
            rx="5"
            [style.fill]="color() ?? palette[i % palette.length]"
            class="origin-left"
            [style.transition]="
              'width var(--duration-smooth) var(--ease-spring-smooth) ' + i * 40 + 'ms'
            "
          />
        </g>
      }
    </svg>
  `,
  host: { class: 'block w-full' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChart {
  readonly points = input.required<ChartPoint[]>();
  readonly label = input('');
  readonly color = input<string | null>(null);
  readonly formatter = input<(value: number) => string>((value) => value.toLocaleString());

  protected readonly palette = PALETTE;
  protected readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  protected readonly width = observeWidth(inject(ElementRef), 480);
  #ready = signal(false);

  protected readonly height = computed(() => Math.max(this.points().length * ROW - 12, 20));
  protected readonly rows = computed(() => {
    const max = Math.max(1, ...this.points().map((p) => p.value));
    const ready = this.#ready();
    return this.points().map((p) => ({
      label: p.label,
      display: this.formatter()(p.value),
      width: ready ? Math.max(p.value > 0 ? 10 : 0, (p.value / max) * this.width()) : 0,
    }));
  });

  constructor() {
    requestAnimationFrame(() => requestAnimationFrame(() => this.#ready.set(true)));
  }

  element(): SVGSVGElement {
    return this.svg().nativeElement;
  }
}
