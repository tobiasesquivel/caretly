import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Clinic } from '../../core/clinic/clinic';
import { BrandMark } from '../../ui/brand-mark/brand-mark';

@Component({
  selector: 'app-clinic-mark',
  template: `
    @if (clinic.settings()?.logoUrl; as logo) {
      <img [src]="logo" alt="" class="size-9 rounded-[10px] object-cover" width="36" height="36" />
    } @else {
      <app-brand-mark [size]="36" />
    }
    @if (showName()) {
      <span class="min-w-0 truncate text-[15px] leading-tight font-semibold tracking-tight">{{
        clinic.name()
      }}</span>
    }
  `,
  imports: [BrandMark],
  host: { class: 'flex min-w-0 items-center gap-2.5' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicMark {
  protected readonly clinic = inject(Clinic);
  readonly showName = input(true);
}
