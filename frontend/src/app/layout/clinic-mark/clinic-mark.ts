import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Clinic } from '../../core/clinic/clinic';

@Component({
  selector: 'app-clinic-mark',
  template: `
    @if (clinic.settings()?.logoUrl; as logo) {
      <img [src]="logo" alt="" class="size-9 rounded-[10px] object-cover" width="36" height="36" />
    } @else {
      <span
        class="grid size-9 place-items-center rounded-[10px] bg-brand text-brand-ink shadow-[0_2px_8px_color-mix(in_oklab,var(--brand)_40%,transparent)]"
      >
        <svg viewBox="0 0 64 64" width="20" height="20" aria-hidden="true">
          <path d="M27 12h10v15h15v10H37v15H27V37H12V27h15z" fill="currentColor" />
        </svg>
      </span>
    }
    @if (showName()) {
      <span class="min-w-0">
        <span class="block truncate text-[15px] leading-tight font-semibold tracking-tight">{{
          clinic.name()
        }}</span>
        @if (showTagline() && clinic.settings()?.tagline; as tagline) {
          <span class="block truncate text-[12px] text-ink-3">{{ tagline }}</span>
        }
      </span>
    }
  `,
  host: { class: 'flex min-w-0 items-center gap-2.5' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicMark {
  protected readonly clinic = inject(Clinic);
  readonly showName = input(true);
  readonly showTagline = input(false);
}
