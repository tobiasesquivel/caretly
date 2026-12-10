import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-backdrop',
  template: `
    <div class="pointer-events-none absolute inset-0 -z-0 overflow-hidden" aria-hidden="true">
      <div
        class="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style="background: radial-gradient(closest-side, color-mix(in oklab, var(--brand) 22%, transparent), transparent)"
      ></div>
      <div
        class="drift absolute top-[280px] -right-40 h-[420px] w-[420px] rounded-full opacity-60 blur-3xl"
        style="background: radial-gradient(closest-side, color-mix(in oklab, var(--sky) 22%, transparent), transparent)"
      ></div>
      <div
        class="absolute inset-0 opacity-[0.35] dark:opacity-[0.12]"
        style="background-image: radial-gradient(color-mix(in oklab, var(--ink) 9%, transparent) 1px, transparent 1px); background-size: 22px 22px; mask-image: radial-gradient(ellipse at top, black 20%, transparent 70%)"
      ></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Backdrop {}
