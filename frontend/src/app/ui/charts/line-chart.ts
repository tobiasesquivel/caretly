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
import { I18n } from '../../core/i18n/i18n';
import { DatePoint } from './date-point';
import { monotonePath } from './monotone-path';
import { observeWidth } from './observe-width';

const HEIGHT = 220;
const PAD_TOP = 16;
const PAD_BOTTOM = 26;
const PAD_LEFT = 28;

@Component({
  selector: 'app-line-chart',
  templateUrl: './line-chart.html',
  host: { class: 'block w-full' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChart {
  readonly #i18n = inject(I18n);
  readonly points = input.required<DatePoint[]>();
  readonly label = input('');
  readonly color = input('var(--brand)');

  protected readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  protected readonly width = observeWidth(inject(ElementRef), 600);
  protected readonly height = HEIGHT;
  protected readonly hover = signal<number | null>(null);
  protected readonly gradientId = `line-${Math.random().toString(36).slice(2, 8)}`;

  protected readonly max = computed(() => {
    const top = Math.max(1, ...this.points().map((p) => p.value));
    const step =
      top <= 5 ? 1 : top <= 20 ? 5 : top <= 50 ? 10 : Math.pow(10, Math.floor(Math.log10(top)));
    return Math.ceil(top / step) * step;
  });

  protected readonly coords = computed(() => {
    const points = this.points();
    const inner = this.width() - PAD_LEFT;
    const step = points.length > 1 ? inner / (points.length - 1) : 0;
    const max = this.max();
    return points.map((p, i) => ({
      x: PAD_LEFT + i * step,
      y: PAD_TOP + (1 - p.value / max) * (HEIGHT - PAD_TOP - PAD_BOTTOM),
      point: p,
    }));
  });

  protected readonly line = computed(() => {
    const coords = this.coords();
    if (coords.length === 0) {
      return '';
    }
    return monotonePath(coords);
  });

  protected readonly area = computed(() => {
    const coords = this.coords();
    if (coords.length === 0) {
      return '';
    }
    const base = HEIGHT - PAD_BOTTOM;
    return `${this.line()} L ${coords[coords.length - 1].x} ${base} L ${coords[0].x} ${base} Z`;
  });

  protected readonly grid = computed(() => {
    const max = this.max();
    return [0, 0.5, 1].map((f) => ({
      y: PAD_TOP + (1 - f) * (HEIGHT - PAD_TOP - PAD_BOTTOM),
      label: Math.round(max * f).toLocaleString(this.#i18n.locale()),
    }));
  });

  protected readonly ticks = computed(() => {
    const coords = this.coords();
    const every = Math.max(
      1,
      Math.ceil(coords.length / Math.max(2, Math.floor(this.width() / 90))),
    );
    const format = new Intl.DateTimeFormat(this.#i18n.locale(), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    return coords
      .filter((_, i) => i % every === 0)
      .map((c) => ({ x: c.x, label: format.format(new Date(`${c.point.date}T12:00:00Z`)) }));
  });

  protected readonly tooltip = computed(() => {
    const index = this.hover();
    if (index === null) {
      return null;
    }
    const c = this.coords()[index];
    if (!c) {
      return null;
    }
    const format = new Intl.DateTimeFormat(this.#i18n.locale(), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    return { ...c, date: format.format(new Date(`${c.point.date}T12:00:00Z`)) };
  });

  protected onMove(event: PointerEvent): void {
    const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
    const x = event.clientX - rect.left;
    const coords = this.coords();
    let best = 0;
    for (let i = 1; i < coords.length; i++) {
      if (Math.abs(coords[i].x - x) < Math.abs(coords[best].x - x)) {
        best = i;
      }
    }
    this.hover.set(coords.length ? best : null);
  }

  element(): SVGSVGElement {
    return this.svg().nativeElement;
  }
}
