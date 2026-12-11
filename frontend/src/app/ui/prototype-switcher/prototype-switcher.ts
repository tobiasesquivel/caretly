import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  isDevMode,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

export interface PrototypeVariantOption {
  key: string;
  name: string;
}

@Component({
  selector: 'app-prototype-switcher',
  template: `
    @if (enabled) {
      <div
        class="fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#0B1220] p-1.5 text-white shadow-[0_12px_32px_-8px_rgb(0_0_0/0.5)] ring-1 ring-white/15"
      >
        <button
          type="button"
          (click)="step(-1)"
          class="grid size-9 place-items-center rounded-full hover:bg-white/10"
          aria-label="Variante anterior"
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
        </button>
        <span class="min-w-56 px-2 text-center text-[13px] font-medium tabular-nums">
          {{ index() + 1 }}/{{ variants().length }} · {{ currentOption()?.key }} ({{
            currentOption()?.name
          }})
        </span>
        <button
          type="button"
          (click)="step(1)"
          class="grid size-9 place-items-center rounded-full hover:bg-white/10"
          aria-label="Variante siguiente"
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </div>
    }
  `,
  host: { '(document:keydown)': 'onKey($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrototypeSwitcher {
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);
  protected readonly enabled = isDevMode();
  readonly variants = input.required<PrototypeVariantOption[]>();
  readonly current = input.required<string>();
  protected readonly index = computed(() =>
    Math.max(
      0,
      this.variants().findIndex((v) => v.key === this.current()),
    ),
  );
  protected readonly currentOption = computed(() => this.variants()[this.index()]);

  protected step(delta: number) {
    const list = this.variants();
    const next = list[(this.index() + delta + list.length) % list.length];
    this.#router.navigate([], {
      relativeTo: this.#route,
      queryParams: { variant: next.key },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected onKey(event: KeyboardEvent) {
    if (!this.enabled || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable]')) return;
    event.preventDefault();
    this.step(event.key === 'ArrowLeft' ? -1 : 1);
  }
}
