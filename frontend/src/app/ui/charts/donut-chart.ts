import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ChartPoint } from './chart-point';
import { PALETTE } from './palette';

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

@Component({
  selector: 'app-donut-chart',
  template: `
    <div class="flex flex-wrap items-center gap-6">
      <svg
        #svg
        width="180"
        height="180"
        viewBox="0 0 180 180"
        role="img"
        [attr.aria-label]="label()"
        class="shrink-0"
      >
        <circle cx="90" cy="90" r="${RADIUS}" fill="none" class="stroke-sunken" stroke-width="22" />
        @for (slice of slices(); track slice.label) {
          <circle
            cx="90"
            cy="90"
            r="${RADIUS}"
            fill="none"
            [style.stroke]="slice.color"
            stroke-width="22"
            [attr.stroke-dasharray]="slice.dash"
            [attr.stroke-dashoffset]="slice.offset"
            transform="rotate(-90 90 90)"
            [style.opacity]="active() === null || active() === slice.label ? 1 : 0.35"
            style="transition: stroke-dasharray var(--duration-smooth) var(--ease-spring-smooth), opacity 200ms ease"
          />
        }
        <text
          x="90"
          y="86"
          text-anchor="middle"
          class="tabular fill-ink text-[26px] font-semibold"
          font-family="inherit"
        >
          {{ total() }}
        </text>
        <text
          x="90"
          y="108"
          text-anchor="middle"
          class="fill-ink-3 text-[12px]"
          font-family="inherit"
        >
          {{ caption() }}
        </text>
      </svg>
      <ul class="min-w-40 flex-1 space-y-2">
        @for (slice of slices(); track slice.label) {
          <li
            class="flex items-center gap-2.5 text-sm"
            (pointerenter)="active.set(slice.label)"
            (pointerleave)="active.set(null)"
          >
            <span class="size-2.5 shrink-0 rounded-full" [style.background]="slice.color"></span>
            <span class="min-w-0 flex-1 truncate text-ink-2">{{ slice.label }}</span>
            <span class="tabular font-semibold">{{ slice.value }}</span>
            <span class="tabular w-10 text-right text-ink-3">{{ slice.percent }}%</span>
          </li>
        }
      </ul>
    </div>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonutChart {
  readonly points = input.required<ChartPoint[]>();
  readonly label = input('');
  readonly caption = input('');
  readonly colors = input<string[]>(PALETTE);

  protected readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  protected readonly active = signal<string | null>(null);
  #ready = signal(false);

  protected readonly total = computed(() => this.points().reduce((sum, p) => sum + p.value, 0));
  protected readonly slices = computed(() => {
    const total = Math.max(1, this.total());
    const ready = this.#ready();
    let start = 0;
    return this.points().map((p, i) => {
      const length = ready ? (p.value / total) * CIRCUMFERENCE : 0;
      const slice = {
        label: p.label,
        value: p.value,
        percent: Math.round((p.value / total) * 100),
        color: this.colors()[i % this.colors().length],
        dash: `${Math.max(0, length - (length > 4 ? 2 : 0))} ${CIRCUMFERENCE}`,
        offset: -start,
      };
      start += length;
      return slice;
    });
  });

  constructor() {
    requestAnimationFrame(() => requestAnimationFrame(() => this.#ready.set(true)));
  }

  element(): SVGSVGElement {
    return this.svg().nativeElement;
  }
}
