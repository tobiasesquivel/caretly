import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SectionLink } from './section-link';

interface Mark {
  x: number;
  y: number;
  width: number;
  height: number;
  vertical: boolean;
  ready: boolean;
  animate: boolean;
}

@Component({
  selector: 'app-section-nav',
  templateUrl: './section-nav.html',
  imports: [RouterLink, RouterLinkActive],
  host: { class: 'block min-w-0' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionNav {
  readonly links = input.required<readonly SectionLink[]>();
  readonly label = input.required<string>();
  readonly vertical = input(false);

  protected readonly verticalClasses =
    'lg:sticky lg:top-6 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:border-b-0';
  protected readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');
  protected readonly anchors = viewChildren<ElementRef<HTMLAnchorElement>>('anchor');
  protected readonly mark = signal<Mark>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    vertical: false,
    ready: false,
    animate: false,
  });
  readonly #current = signal<string | null>(null);
  readonly #size = signal(0);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.#size.update((n) => n + 1));
      observer.observe(this.nav().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect({
      read: () => {
        this.#size();
        const index = this.links().findIndex((l) => l.path === this.#current());
        const anchor = this.anchors()[index]?.nativeElement;
        if (!anchor) {
          return;
        }
        const nav = this.nav().nativeElement;
        const vertical = getComputedStyle(nav).flexDirection === 'column';
        const current = untracked(this.mark);
        const next: Mark = {
          x: anchor.offsetLeft,
          y: vertical ? anchor.offsetTop : anchor.offsetTop + anchor.offsetHeight - 2,
          width: anchor.offsetWidth,
          height: vertical ? anchor.offsetHeight : 2,
          vertical,
          ready: anchor.offsetWidth > 0,
          animate: current.ready && current.vertical === vertical,
        };
        if (JSON.stringify(current) !== JSON.stringify(next)) {
          this.mark.set(next);
        }
        if (!vertical && nav.scrollWidth > nav.clientWidth) {
          const left = anchor.offsetLeft - 16;
          const right = anchor.offsetLeft + anchor.offsetWidth + 16 - nav.clientWidth;
          if (nav.scrollLeft > left) nav.scrollTo({ left, behavior: 'smooth' });
          else if (nav.scrollLeft < right) nav.scrollTo({ left: right, behavior: 'smooth' });
        }
      },
    });
  }

  protected activate(path: string, active: boolean): void {
    if (active) {
      this.#current.set(path);
    }
  }
}
